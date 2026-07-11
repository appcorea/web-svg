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

// 닫힌 자유곡선 스트로크의 이음새 정리.
// 1) 시작점 반경(closeR) 안으로 되돌아온 꼬리를 잘라내고
// 2) 이음새를 건너는 방향이 양끝의 진행 방향과 60° 이상 어긋나면(갈고리/교차)
//    맞을 때까지 양끝을 조금 더 다듬는다 — 남으면 코너로 감지돼 잔여 앵커가 생긴다.
export function trimStrokeSeam(pts, closeR) {
  const body = [...pts]
  while (body.length > 3 && dist(body[body.length - 1], body[0]) < closeR) body.pop()

  const seamDot = (tailSide) => {
    const m = body.length
    const chord = { x: body[0].x - body[m - 1].x, y: body[0].y - body[m - 1].y }
    const cLen = Math.hypot(chord.x, chord.y) || 1
    let i
    let acc = 0
    let v
    if (tailSide) {
      i = m - 1
      while (i > 0 && acc < closeR) {
        acc += dist(body[i], body[i - 1])
        i--
      }
      v = { x: body[m - 1].x - body[i].x, y: body[m - 1].y - body[i].y }
    } else {
      i = 0
      while (i < m - 1 && acc < closeR) {
        acc += dist(body[i], body[i + 1])
        i++
      }
      v = { x: body[i].x - body[0].x, y: body[i].y - body[0].y }
    }
    const vLen = Math.hypot(v.x, v.y) || 1
    return (chord.x * v.x + chord.y * v.y) / (cLen * vLen)
  }

  const maxExtra = Math.max(4, Math.floor(body.length * 0.15))
  for (let cut = 0; cut < maxExtra && body.length > 4 && seamDot(true) < 0.5; cut++) body.pop()
  for (let cut = 0; cut < maxExtra && body.length > 4 && seamDot(false) < 0.5; cut++) body.shift()
  return body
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

export function countAnchors(subpaths) {
  return subpaths.reduce((sum, sp) => sum + sp.anchors.length, 0)
}

// ---------- 패스 단순화 (Schneider 큐빅 적합, Graphics Gems) ----------

const vNormalize = (v) => {
  const l = Math.hypot(v.x, v.y)
  return l > 1e-12 ? { x: v.x / l, y: v.y / l } : { x: 0, y: 0 }
}

function bezPoint(b, t) {
  const u = 1 - t
  const w0 = u * u * u
  const w1 = 3 * u * u * t
  const w2 = 3 * u * t * t
  const w3 = t * t * t
  return {
    x: w0 * b[0].x + w1 * b[1].x + w2 * b[2].x + w3 * b[3].x,
    y: w0 * b[0].y + w1 * b[1].y + w2 * b[2].y + w3 * b[3].y,
  }
}

function chordLengthParameterize(pts) {
  const u = [0]
  for (let i = 1; i < pts.length; i++) u.push(u[i - 1] + dist(pts[i], pts[i - 1]))
  const total = u[u.length - 1] || 1
  return u.map((v) => v / total)
}

// 양 끝점·접선을 고정하고 최소제곱으로 제어점 길이(alpha)를 구한다
function generateBezier(pts, u, tHat1, tHat2) {
  const n = pts.length
  const first = pts[0]
  const last = pts[n - 1]
  let c00 = 0
  let c01 = 0
  let c11 = 0
  let x0 = 0
  let x1 = 0
  for (let i = 0; i < n; i++) {
    const t = u[i]
    const s = 1 - t
    const b0 = s * s * s
    const b1 = 3 * t * s * s
    const b2 = 3 * t * t * s
    const b3 = t * t * t
    const a0 = { x: tHat1.x * b1, y: tHat1.y * b1 }
    const a1 = { x: tHat2.x * b2, y: tHat2.y * b2 }
    const tmp = {
      x: pts[i].x - (first.x * (b0 + b1) + last.x * (b2 + b3)),
      y: pts[i].y - (first.y * (b0 + b1) + last.y * (b2 + b3)),
    }
    c00 += a0.x * a0.x + a0.y * a0.y
    c01 += a0.x * a1.x + a0.y * a1.y
    c11 += a1.x * a1.x + a1.y * a1.y
    x0 += a0.x * tmp.x + a0.y * tmp.y
    x1 += a1.x * tmp.x + a1.y * tmp.y
  }
  const det = c00 * c11 - c01 * c01
  let alphaL = 0
  let alphaR = 0
  if (Math.abs(det) > 1e-12) {
    alphaL = (x0 * c11 - x1 * c01) / det
    alphaR = (c00 * x1 - c01 * x0) / det
  }
  const segLen = dist(first, last)
  if (alphaL < 1e-6 * segLen || alphaR < 1e-6 * segLen) {
    alphaL = segLen / 3
    alphaR = segLen / 3
  }
  return [
    first,
    { x: first.x + tHat1.x * alphaL, y: first.y + tHat1.y * alphaL },
    { x: last.x + tHat2.x * alphaR, y: last.y + tHat2.y * alphaR },
    last,
  ]
}

function computeMaxError(pts, bez, u) {
  let maxD = 0
  let split = pts.length >> 1
  for (let i = 1; i < pts.length - 1; i++) {
    const p = bezPoint(bez, u[i])
    const d = (p.x - pts[i].x) ** 2 + (p.y - pts[i].y) ** 2
    if (d > maxD) {
      maxD = d
      split = i
    }
  }
  return [maxD, split]
}

// 뉴턴-랩슨으로 파라미터 보정
function newtonStep(b, p, t) {
  const s = 1 - t
  const q = bezPoint(b, t)
  const d1 = {
    x: 3 * ((b[1].x - b[0].x) * s * s + 2 * (b[2].x - b[1].x) * s * t + (b[3].x - b[2].x) * t * t),
    y: 3 * ((b[1].y - b[0].y) * s * s + 2 * (b[2].y - b[1].y) * s * t + (b[3].y - b[2].y) * t * t),
  }
  const d2 = {
    x: 6 * ((b[2].x - 2 * b[1].x + b[0].x) * s + (b[3].x - 2 * b[2].x + b[1].x) * t),
    y: 6 * ((b[2].y - 2 * b[1].y + b[0].y) * s + (b[3].y - 2 * b[2].y + b[1].y) * t),
  }
  const dx = q.x - p.x
  const dy = q.y - p.y
  const num = dx * d1.x + dy * d1.y
  const den = d1.x * d1.x + d1.y * d1.y + dx * d2.x + dy * d2.y
  if (Math.abs(den) < 1e-12) return t
  return Math.min(1, Math.max(0, t - num / den))
}

function fitCubic(pts, tHat1, tHat2, tolSq, out) {
  if (pts.length === 2) {
    const d = dist(pts[0], pts[1]) / 3
    out.push([
      pts[0],
      { x: pts[0].x + tHat1.x * d, y: pts[0].y + tHat1.y * d },
      { x: pts[1].x + tHat2.x * d, y: pts[1].y + tHat2.y * d },
      pts[1],
    ])
    return
  }
  let u = chordLengthParameterize(pts)
  let bez = generateBezier(pts, u, tHat1, tHat2)
  let [maxErr, split] = computeMaxError(pts, bez, u)
  if (maxErr < tolSq) {
    out.push(bez)
    return
  }
  // 오차가 크지 않으면 파라미터 보정을 몇 번 시도
  if (maxErr < tolSq * 16) {
    for (let i = 0; i < 4; i++) {
      u = u.map((t, j) => newtonStep(bez, pts[j], t))
      bez = generateBezier(pts, u, tHat1, tHat2)
      ;[maxErr, split] = computeMaxError(pts, bez, u)
      if (maxErr < tolSq) {
        out.push(bez)
        return
      }
    }
  }
  // 최대 오차 지점에서 분할해 재귀 적합
  const center = vNormalize({
    x: pts[split - 1].x - pts[split + 1].x,
    y: pts[split - 1].y - pts[split + 1].y,
  })
  fitCubic(pts.slice(0, split + 1), tHat1, center, tolSq, out)
  fitCubic(pts.slice(split), { x: -center.x, y: -center.y }, tHat2, tolSq, out)
}

// 앵커에서 나가는/들어오는 진행 방향 단위 벡터
function segTangentOut(a0, a1) {
  let v = { x: a0.out.x - a0.x, y: a0.out.y - a0.y }
  if (Math.hypot(v.x, v.y) < 1e-9) v = { x: a1.in.x - a0.x, y: a1.in.y - a0.y }
  if (Math.hypot(v.x, v.y) < 1e-9) v = { x: a1.x - a0.x, y: a1.y - a0.y }
  return vNormalize(v)
}

function segTangentIn(a0, a1) {
  let v = { x: a1.x - a1.in.x, y: a1.y - a1.in.y }
  if (Math.hypot(v.x, v.y) < 1e-9) v = { x: a1.x - a0.out.x, y: a1.y - a0.out.y }
  if (Math.hypot(v.x, v.y) < 1e-9) v = { x: a1.x - a0.x, y: a1.y - a0.y }
  return vNormalize(v)
}

const CORNER_COS = 0.5 // 진행 방향이 60° 이상 꺾이면 코너로 보고 유지

// 앵커로 들어오는/나가는 진행 방향. 인접 세그먼트가 win보다 짧으면(노이즈 가능성)
// win 거리만큼 떨어진 지점과의 코드(chord) 방향으로 대체해 지터 오탐을 줄인다.
function travelDir(sp, ai, step, win) {
  const n = sp.anchors.length
  const a = sp.anchors[ai]
  const adjIdx = (ai + step + n) % n
  if (dist(sp.anchors[adjIdx], a) >= win) {
    return step < 0 ? segTangentIn(sp.anchors[adjIdx], a) : segTangentOut(a, sp.anchors[adjIdx])
  }
  let idx = ai
  let prev = a
  let acc = 0
  for (let s = 0; s < n - 1; s++) {
    const nx = idx + step
    if (!sp.closed && (nx < 0 || nx >= n)) break
    idx = (nx + n) % n
    const q = sp.anchors[idx]
    acc += dist(prev, q)
    prev = q
    if (acc >= win) break
  }
  // step<0: 뒤쪽 점→앵커 방향(들어옴), step>0: 앵커→앞쪽 점 방향(나감)
  return vNormalize(step < 0
    ? { x: a.x - prev.x, y: a.y - prev.y }
    : { x: prev.x - a.x, y: prev.y - a.y })
}

function isCorner(sp, ai, tol) {
  const win = Math.max(tol * 3, 1e-6)
  const tin = travelDir(sp, ai, -1, win)
  const tout = travelDir(sp, ai, 1, win)
  return tin.x * tout.x + tin.y * tout.y < CORNER_COS
}

// 구간(run) i0부터 segs개 세그먼트를 샘플링해 다시 적합.
// 반환: { anchors: [시작 경계 + 중간 앵커들], endIn: 끝 경계의 새 in 핸들 } 또는 null(이득 없음)
function fitRun(sp, i0, segs, tol) {
  const n = sp.anchors.length
  const steps = Math.min(24, Math.max(4, Math.floor(2000 / segs)))
  const pts = []
  for (let s = 0; s < segs; s++) {
    const a0 = sp.anchors[(i0 + s) % n]
    const a1 = sp.anchors[(i0 + s + 1) % n]
    for (let k = 0; k < steps; k++) pts.push(segmentPoint(a0, a1, k / steps))
  }
  const endA = sp.anchors[(i0 + segs) % n]
  pts.push({ x: endA.x, y: endA.y })
  const dedup = [pts[0]]
  for (const p of pts) if (dist(p, dedup[dedup.length - 1]) > 1e-6) dedup.push(p)
  if (dedup.length < 3) return null

  const aStart = sp.anchors[i0 % n]
  const tHat1 = segTangentOut(aStart, sp.anchors[(i0 + 1) % n])
  const tIn = segTangentIn(sp.anchors[(i0 + segs - 1 + n) % n], endA)
  const cubics = []
  fitCubic(dedup, tHat1, { x: -tIn.x, y: -tIn.y }, tol * tol, cubics)
  if (!cubics.length || cubics.length >= segs) return null

  const anchors = [
    { ...aStart, in: { ...aStart.in }, out: { x: cubics[0][1].x, y: cubics[0][1].y } },
  ]
  for (let i = 1; i < cubics.length; i++) {
    anchors.push({
      x: cubics[i][0].x,
      y: cubics[i][0].y,
      in: { x: cubics[i - 1][2].x, y: cubics[i - 1][2].y },
      out: { x: cubics[i][1].x, y: cubics[i][1].y },
    })
  }
  const last = cubics[cubics.length - 1][2]
  return { anchors, endIn: { x: last.x, y: last.y } }
}

// 패스 단순화. selKeys(Set of "si:ai")가 있으면 선택된 앵커만 제거 대상.
// 코너(급격한 방향 전환)와 미선택 앵커는 경계로 유지하고, 그 사이 구간을 곡선 적합으로 재구성한다.
export function simplifySubpaths(subpaths, selKeys, tol = 1) {
  return subpaths.map((sp, si) => {
    const n = sp.anchors.length
    const segCount = sp.closed ? n : n - 1
    if (n < 3 || segCount < 2) return sp

    const selected = (ai) => !selKeys || selKeys.has(si + ':' + ai)
    const boundaries = []
    for (let ai = 0; ai < n; ai++) {
      const endpoint = !sp.closed && (ai === 0 || ai === n - 1)
      if (endpoint || !selected(ai) || isCorner(sp, ai, tol)) boundaries.push(ai)
    }

    const runs = []
    if (!boundaries.length) {
      if (!sp.closed) return sp
      runs.push({ i0: 0, segs: n }) // 전체가 매끄러운 닫힌 루프
    } else if (sp.closed) {
      for (let i = 0; i < boundaries.length; i++) {
        const b0 = boundaries[i]
        const b1 = boundaries[(i + 1) % boundaries.length]
        runs.push({ i0: b0, segs: (b1 - b0 + n) % n || n })
      }
    } else {
      for (let i = 0; i + 1 < boundaries.length; i++) {
        runs.push({ i0: boundaries[i], segs: boundaries[i + 1] - boundaries[i] })
      }
    }

    const fitted = new Map()
    for (const r of runs) {
      if (r.segs < 2) continue
      const f = fitRun(sp, r.i0, r.segs, tol)
      if (f) fitted.set(r.i0, f)
    }
    if (!fitted.size) return sp

    const out = []
    let pendingIn = null // 직전 run이 적합되었으면 다음 경계 앵커의 in 핸들 교체
    for (const r of runs) {
      const f = fitted.get(r.i0)
      const startOrig = sp.anchors[r.i0 % n]
      if (f) {
        const [head, ...rest] = structuredClone(f.anchors)
        out.push(pendingIn ? { ...head, in: pendingIn } : head)
        out.push(...rest)
        pendingIn = { ...f.endIn }
      } else {
        const head = structuredClone(startOrig)
        out.push(pendingIn ? { ...head, in: pendingIn } : head)
        for (let s = 1; s < r.segs; s++) out.push(structuredClone(sp.anchors[(r.i0 + s) % n]))
        pendingIn = null
      }
    }
    if (!sp.closed) {
      const last = structuredClone(sp.anchors[n - 1])
      if (pendingIn) last.in = pendingIn
      out.push(last)
    } else if (pendingIn) {
      out[0] = { ...out[0], in: pendingIn }
    }
    return { ...sp, anchors: out }
  })
}
