import svgpath from 'svgpath'

// 패스 모델: subpath = { anchors: [{x, y, in:{x,y}, out:{x,y}}], closed: bool }
// in/out 은 절대 좌표의 베지어 제어점. 직선 구간은 제어점이 앵커 위치와 같다.

export function mkAnchor(x, y) {
  return { x, y, in: { x, y }, out: { x, y } }
}

export const near = (a, b, eps = 0.001) => Math.abs(a - b) < eps

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// d 문자열 → subpaths (arc/shorthand는 svgpath로 큐빅 변환)
export function parsePathD(d) {
  let p
  try {
    p = svgpath(d).abs().unshort().unarc()
  } catch {
    return []
  }
  const subpaths = []
  let cur = null

  const ensureOpen = (x, y) => {
    if (!cur || cur.closed) {
      cur = { anchors: [mkAnchor(x, y)], closed: false }
      subpaths.push(cur)
    }
  }

  p.iterate((s, idx, px, py) => {
    const cmd = s[0]
    if (cmd === 'M') {
      cur = { anchors: [mkAnchor(s[1], s[2])], closed: false }
      subpaths.push(cur)
    } else if (cmd === 'L') {
      ensureOpen(px, py)
      cur.anchors.push(mkAnchor(s[1], s[2]))
    } else if (cmd === 'H') {
      ensureOpen(px, py)
      cur.anchors.push(mkAnchor(s[1], py))
    } else if (cmd === 'V') {
      ensureOpen(px, py)
      cur.anchors.push(mkAnchor(px, s[1]))
    } else if (cmd === 'C') {
      ensureOpen(px, py)
      const prev = cur.anchors[cur.anchors.length - 1]
      prev.out = { x: s[1], y: s[2] }
      const a = mkAnchor(s[5], s[6])
      a.in = { x: s[3], y: s[4] }
      cur.anchors.push(a)
    } else if (cmd === 'Q') {
      ensureOpen(px, py)
      const prev = cur.anchors[cur.anchors.length - 1]
      prev.out = { x: px + (2 / 3) * (s[1] - px), y: py + (2 / 3) * (s[2] - py) }
      const a = mkAnchor(s[3], s[4])
      a.in = { x: s[3] + (2 / 3) * (s[1] - s[3]), y: s[4] + (2 / 3) * (s[2] - s[4]) }
      cur.anchors.push(a)
    } else if (cmd === 'Z') {
      if (cur && cur.anchors.length > 1) {
        const first = cur.anchors[0]
        const last = cur.anchors[cur.anchors.length - 1]
        if (near(first.x, last.x, 0.01) && near(first.y, last.y, 0.01)) {
          first.in = { ...last.in }
          cur.anchors.pop()
        }
        cur.closed = true
      }
    }
  })
  return subpaths.filter((sp) => sp.anchors.length > 0)
}

function isStraight(a0, a1) {
  return (
    near(a0.out.x, a0.x) && near(a0.out.y, a0.y) && near(a1.in.x, a1.x) && near(a1.in.y, a1.y)
  )
}

// subpaths → d 문자열
export function subpathsToD(subpaths, precision = 2) {
  const fmt = (n) => {
    const r = +n.toFixed(precision)
    return Object.is(r, -0) ? 0 : r
  }
  let d = ''
  for (const sp of subpaths) {
    const a = sp.anchors
    if (!a.length) continue
    d += `M ${fmt(a[0].x)} ${fmt(a[0].y)} `
    const n = a.length
    const segCount = sp.closed ? n : n - 1
    for (let i = 0; i < segCount; i++) {
      const p0 = a[i]
      const p1 = a[(i + 1) % n]
      if (isStraight(p0, p1)) {
        d += `L ${fmt(p1.x)} ${fmt(p1.y)} `
      } else {
        d += `C ${fmt(p0.out.x)} ${fmt(p0.out.y)} ${fmt(p1.in.x)} ${fmt(p1.in.y)} ${fmt(p1.x)} ${fmt(p1.y)} `
      }
    }
    if (sp.closed) d += 'Z '
  }
  return d.trim()
}

function cubicAt(p0, p1, p2, p3, t) {
  const u = 1 - t
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
}

export function segmentPoint(a0, a1, t) {
  if (isStraight(a0, a1)) {
    return { x: a0.x + (a1.x - a0.x) * t, y: a0.y + (a1.y - a0.y) * t }
  }
  return {
    x: cubicAt(a0.x, a0.out.x, a1.in.x, a1.x, t),
    y: cubicAt(a0.y, a0.out.y, a1.in.y, a1.y, t),
  }
}

export function subpathsBounds(subpaths) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const add = (x, y) => {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  for (const sp of subpaths) {
    const a = sp.anchors
    const n = a.length
    const segCount = sp.closed ? n : n - 1
    if (n === 1) add(a[0].x, a[0].y)
    for (let i = 0; i < segCount; i++) {
      const p0 = a[i]
      const p1 = a[(i + 1) % n]
      add(p0.x, p0.y)
      add(p1.x, p1.y)
      if (!isStraight(p0, p1)) {
        for (let k = 1; k < 16; k++) {
          const q = segmentPoint(p0, p1, k / 16)
          add(q.x, q.y)
        }
      }
    }
  }
  if (minX === Infinity) return null
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

// 각 점에 좌표 변환 f({x,y} → {x,y}) 적용
export function transformSubpaths(subpaths, f) {
  return subpaths.map((sp) => ({
    closed: sp.closed,
    anchors: sp.anchors.map((a) => {
      const p = f(a.x, a.y)
      return { x: p.x, y: p.y, in: f(a.in.x, a.in.y), out: f(a.out.x, a.out.y) }
    }),
  }))
}

export function translateFn(dx, dy) {
  return (x, y) => ({ x: x + dx, y: y + dy })
}

export function scaleFn(sx, sy, cx, cy) {
  return (x, y) => ({ x: cx + (x - cx) * sx, y: cy + (y - cy) * sy })
}

export function rotateFn(deg, cx, cy) {
  const r = (deg * Math.PI) / 180
  const cos = Math.cos(r)
  const sin = Math.sin(r)
  return (x, y) => {
    const dx = x - cx
    const dy = y - cy
    return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos }
  }
}

const lerp = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })

// 세그먼트를 t에서 분할 → { a0out, anchor, a1in }
export function splitSegment(a0, a1, t) {
  if (isStraight(a0, a1)) {
    const q = lerp(a0, a1, t)
    return { a0out: { x: a0.x, y: a0.y }, anchor: mkAnchor(q.x, q.y), a1in: { x: a1.x, y: a1.y } }
  }
  const p0 = { x: a0.x, y: a0.y }
  const p1 = { ...a0.out }
  const p2 = { ...a1.in }
  const p3 = { x: a1.x, y: a1.y }
  const p01 = lerp(p0, p1, t)
  const p12 = lerp(p1, p2, t)
  const p23 = lerp(p2, p3, t)
  const p012 = lerp(p01, p12, t)
  const p123 = lerp(p12, p23, t)
  const q = lerp(p012, p123, t)
  return {
    a0out: p01,
    anchor: { x: q.x, y: q.y, in: p012, out: p123 },
    a1in: p23,
  }
}

// 클릭 지점에서 가장 가까운 세그먼트/t 찾기
export function nearestOnSubpaths(subpaths, pt) {
  let best = null
  subpaths.forEach((sp, si) => {
    const a = sp.anchors
    const n = a.length
    const segCount = sp.closed ? n : n - 1
    for (let i = 0; i < segCount; i++) {
      const p0 = a[i]
      const p1 = a[(i + 1) % n]
      for (let k = 0; k <= 48; k++) {
        const t = k / 48
        const q = segmentPoint(p0, p1, t)
        const d = dist(q, pt)
        if (!best || d < best.d) best = { si, ai: i, t, d, point: q }
      }
    }
  })
  return best
}

// 문자열 transform 을 점 하나에 적용 (svgpath 재활용)
export function transformPointByChain(x, y, chain) {
  if (!chain || !chain.trim()) return { x, y }
  try {
    const out = svgpath(`M ${x} ${y}`).transform(chain).toString()
    const m = out.match(/M\s*(-?[\d.e+-]+)[\s,]+(-?[\d.e+-]+)/i)
    if (m) return { x: parseFloat(m[1]), y: parseFloat(m[2]) }
  } catch {
    /* ignore */
  }
  return { x, y }
}

// transform 체인의 근사 스케일/회전
export function chainScaleRotation(chain) {
  const o = transformPointByChain(0, 0, chain)
  const px = transformPointByChain(1, 0, chain)
  const py = transformPointByChain(0, 1, chain)
  return {
    sx: dist(o, px),
    sy: dist(o, py),
    rotation: (Math.atan2(px.y - o.y, px.x - o.x) * 180) / Math.PI,
  }
}

export function applyChainToD(d, chain) {
  if (!chain || !chain.trim()) return d
  try {
    return svgpath(d).transform(chain).toString()
  } catch {
    return d
  }
}

// ---------- 연필(자유곡선) ----------

// Ramer–Douglas–Peucker 단순화
export function simplifyPoints(pts, tol) {
  if (pts.length < 3) return pts.slice()
  const keep = new Array(pts.length).fill(false)
  keep[0] = keep[pts.length - 1] = true
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const p0 = pts[a]
    const p1 = pts[b]
    const dx = p1.x - p0.x
    const dy = p1.y - p0.y
    const len = Math.hypot(dx, dy) || 1e-9
    let maxD = 0
    let maxI = -1
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i].x - dx * pts[i].y + p1.x * p0.y - p1.y * p0.x) / len
      if (d > maxD) {
        maxD = d
        maxI = i
      }
    }
    if (maxD > tol && maxI > 0) {
      keep[maxI] = true
      stack.push([a, maxI], [maxI, b])
    }
  }
  return pts.filter((_, i) => keep[i])
}

// 점 목록 → 스무스 베지어 서브패스 (Catmull-Rom 유사 접선)
export function pointsToSmoothSubpath(points, closed) {
  const n = points.length
  const anchors = points.map((p, i) => {
    let prev
    let next
    if (closed) {
      prev = points[(i - 1 + n) % n]
      next = points[(i + 1) % n]
    } else {
      prev = points[Math.max(0, i - 1)]
      next = points[Math.min(n - 1, i + 1)]
    }
    const vx = (next.x - prev.x) / 6
    const vy = (next.y - prev.y) / 6
    if (!closed && (i === 0 || i === n - 1)) return mkAnchor(p.x, p.y)
    return {
      x: p.x,
      y: p.y,
      in: { x: p.x - vx, y: p.y - vy },
      out: { x: p.x + vx, y: p.y + vy },
    }
  })
  return { anchors, closed }
}

// ---------- 노드 편집 ----------

// 세그먼트 (si, ai)~(ai+1) 를 t 에서 분할해 앵커 삽입
export function insertAnchorAt(subpaths, si, ai, t) {
  const sps = structuredClone(subpaths)
  const sp = sps[si]
  const n = sp.anchors.length
  const j = (ai + 1) % n
  const res = splitSegment(sp.anchors[ai], sp.anchors[j], t)
  sp.anchors[ai].out = res.a0out
  sp.anchors[j].in = res.a1in
  sp.anchors.splice(ai + 1, 0, res.anchor)
  return { subpaths: sps, index: ai + 1 }
}

// 코너 ↔ 스무스 토글
export function toggleAnchorType(subpaths, si, ai) {
  const sps = structuredClone(subpaths)
  const sp = sps[si]
  const a = sp.anchors[ai]
  const hasHandles =
    !near(a.in.x, a.x) || !near(a.in.y, a.y) || !near(a.out.x, a.x) || !near(a.out.y, a.y)
  if (hasHandles) {
    a.in = { x: a.x, y: a.y }
    a.out = { x: a.x, y: a.y }
  } else {
    const n = sp.anchors.length
    const prev = sp.anchors[(ai - 1 + n) % n]
    const next = sp.anchors[(ai + 1) % n]
    let dx = next.x - prev.x
    let dy = next.y - prev.y
    const len = Math.hypot(dx, dy) || 1
    dx /= len
    dy /= len
    const h = Math.max(dist(prev, a), dist(next, a)) / 3 || 20
    a.out = { x: a.x + dx * h, y: a.y + dy * h }
    a.in = { x: a.x - dx * h, y: a.y - dy * h }
  }
  return sps
}

// 선택 앵커 삭제 (sels: Set of "si:ai"). 앵커 2개 미만이 된 서브패스는 제거.
export function deleteAnchors(subpaths, sels) {
  const out = []
  subpaths.forEach((sp, si) => {
    const anchors = sp.anchors.filter((a, ai) => !sels.has(si + ':' + ai))
    if (anchors.length >= 2) out.push({ ...sp, anchors })
  })
  return out
}
