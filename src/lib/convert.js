import ImageTracer from 'imagetracerjs'

// 트레이싱 프리셋 (래스터 → SVG)
export const TRACE_PRESETS = {
  default: { label: '기본', options: { numberofcolors: 16, ltres: 1, qtres: 1, pathomit: 8 } },
  photo: { label: '사진 (상세)', options: { numberofcolors: 32, ltres: 0.5, qtres: 0.5, pathomit: 2 } },
  logo: { label: '로고 (단순)', options: { numberofcolors: 8, ltres: 2, qtres: 2, pathomit: 16 } },
  bw: { label: '흑백', options: { numberofcolors: 2, colorsampling: 0, ltres: 1, qtres: 1, pathomit: 8 } },
}

// 완전히 투명한(보이지 않는) 패스는 트레이싱 결과에서 빼 파일을 가볍게 만든다
export function stripTransparentPaths(svgstr) {
  return svgstr.replace(/<path[^>]*opacity="0"[^>]*\/>/g, '')
}

// Raster (PNG/JPG/...) -> SVG string
// filters: { bgRemove, outline } — 트레이싱 전에 적용해 배경 없는 SVG를 만들 수 있다
export async function rasterToSvg(file, options = {}, filters = {}) {
  const opts = {
    ltres: 1,
    qtres: 1,
    pathomit: 8,
    numberofcolors: 16,
    ...options,
  }
  const useFilters = !!(filters.bgRemove?.enabled || filters.outline?.enabled)
  const img = await loadRasterImage(file)
  const width = img.naturalWidth
  const height = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  if (filters.bgRemove?.enabled) applyBackgroundRemoval(ctx, width, height, filters.bgRemove)
  if (filters.outline?.enabled) applyOutline(ctx, width, height, filters.outline)
  const svgstr = ImageTracer.imagedataToSVG(ctx.getImageData(0, 0, width, height), opts)
  return useFilters ? stripTransparentPaths(svgstr) : svgstr
}

const RASTER_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

export const extForFormat = (f) => (f === 'jpeg' ? 'jpg' : f)

// SVG (File or string) -> Blob (png/jpeg/webp/pdf)
export async function svgToRaster(svgInput, opts = {}) {
  const svgText = typeof svgInput === 'string' ? svgInput : await svgInput.text()
  const dims = extractSvgSize(svgText)
  const img = await loadSvgImage(svgText, dims)
  return imageElementToBlob(
    img, dims.width || img.naturalWidth, dims.height || img.naturalHeight, opts
  )
}

// 어떤 이미지 파일(SVG/PNG/JPG/GIF/BMP/WEBP)이든 -> Blob (png/jpeg/webp/pdf)
export async function imageToRaster(file, opts = {}) {
  if (isSvgFile(file)) return svgToRaster(file, opts)
  const img = await loadRasterImage(file)
  return imageElementToBlob(img, img.naturalWidth, img.naturalHeight, opts)
}

// 크기 옵션(sizeMode: scale/width/height/exact)에 따라 출력 크기 계산
export function computeOutputSize(w0, h0, o = {}) {
  w0 = w0 || 512
  h0 = h0 || 512
  const mode = o.sizeMode || 'scale'
  if (mode === 'width' && o.width > 0) return [o.width, (h0 * o.width) / w0]
  if (mode === 'height' && o.height > 0) return [(w0 * o.height) / h0, o.height]
  if (mode === 'exact' && o.width > 0 && o.height > 0) {
    if (o.keepRatio) {
      const k = Math.min(o.width / w0, o.height / h0)
      return [w0 * k, h0 * k]
    }
    return [o.width, o.height]
  }
  const k = o.scale || 1
  return [w0 * k, h0 * k]
}

// ---------- 공용 픽셀 유틸 ----------

export function hexToRgb(hex, fallback = [255, 255, 255]) {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(hex || '').trim())
  if (!m) return fallback
  let s = m[1]
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
}

const EDT_INF = 1e20

// Felzenszwalb–Huttenlocher 1D 제곱거리 변환
function edt1d(f, d, v, z, n) {
  let k = 0
  v[0] = 0
  z[0] = -EDT_INF
  z[1] = EDT_INF
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    while (s <= z[k]) {
      k--
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    }
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = EDT_INF
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]
  }
}

// grid: 씨앗=0, 그 외=EDT_INF → 각 칸에서 가장 가까운 씨앗까지의 제곱거리로 덮어쓴다
function edt2d(grid, w, h) {
  const m = Math.max(w, h)
  const f = new Float64Array(m)
  const d = new Float64Array(m)
  const v = new Int32Array(m)
  const z = new Float64Array(m + 1)
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x]
    edt1d(f, d, v, z, h)
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y]
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x]
    edt1d(f, d, v, z, w)
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x]
  }
}

// ---------- 배경 제거 ----------

export const DEFAULT_BG_REMOVE = {
  enabled: false, mode: 'auto', color: '#ffffff', tolerance: 25, edgesOnly: true, feather: 1,
}

// 테두리 픽셀의 최빈색을 배경색으로 추정
function detectBgColor(d, w, h) {
  const buckets = new Map()
  const add = (i) => {
    const j = i * 4
    if (d[j + 3] < 8) return // 이미 투명한 곳은 무시
    const key = ((d[j] >> 4) << 8) | ((d[j + 1] >> 4) << 4) | (d[j + 2] >> 4)
    let e = buckets.get(key)
    if (!e) buckets.set(key, (e = { n: 0, r: 0, g: 0, b: 0 }))
    e.n++
    e.r += d[j]
    e.g += d[j + 1]
    e.b += d[j + 2]
  }
  for (let x = 0; x < w; x++) {
    add(x)
    add((h - 1) * w + x)
  }
  for (let y = 0; y < h; y++) {
    add(y * w)
    add(y * w + w - 1)
  }
  let best = null
  for (const e of buckets.values()) if (!best || e.n > best.n) best = e
  if (!best) return [255, 255, 255]
  return [Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n)]
}

// 알파 채널만 박스 블러 (가장자리 부드럽게)
function featherAlpha(d, w, h, radius) {
  const r = Math.round(radius)
  if (r < 1) return
  const n = w * h
  const win = r * 2 + 1
  const a = new Float32Array(n)
  const tmp = new Float32Array(n)
  for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let k = -r; k <= r; k++) s += a[y * w + Math.min(w - 1, Math.max(0, x + k))]
      tmp[y * w + x] = s / win
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let s = 0
      for (let k = -r; k <= r; k++) s += tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x]
      d[(y * w + x) * 4 + 3] = Math.round(s / win)
    }
  }
}

// 단색 배경을 투명하게. 경계는 색 거리에 따라 부분 투명으로 처리해 계단 현상을 줄인다.
export function applyBackgroundRemoval(ctx, width, height, opts = {}) {
  const img = ctx.getImageData(0, 0, width, height)
  const d = img.data
  const n = width * height
  const tol = (Math.max(0, Math.min(100, opts.tolerance ?? 25)) / 100) * 441.67
  const inner = tol * 0.5
  const target =
    opts.mode === 'color' ? hexToRgb(opts.color, [255, 255, 255]) : detectBgColor(d, width, height)

  const dist = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const j = i * 4
    dist[i] = Math.hypot(d[j] - target[0], d[j + 1] - target[1], d[j + 2] - target[2])
  }

  const removable = new Uint8Array(n)
  if (opts.edgesOnly !== false) {
    // 가장자리에서 이어진 배경만 (안쪽의 같은 색은 보존)
    const stack = []
    const push = (i) => {
      if (!removable[i] && dist[i] <= tol) {
        removable[i] = 1
        stack.push(i)
      }
    }
    for (let x = 0; x < width; x++) {
      push(x)
      push((height - 1) * width + x)
    }
    for (let y = 0; y < height; y++) {
      push(y * width)
      push(y * width + width - 1)
    }
    while (stack.length) {
      const i = stack.pop()
      const x = i % width
      const y = (i / width) | 0
      if (x > 0) push(i - 1)
      if (x < width - 1) push(i + 1)
      if (y > 0) push(i - width)
      if (y < height - 1) push(i + width)
    }
  } else {
    for (let i = 0; i < n; i++) if (dist[i] <= tol) removable[i] = 1
  }

  const span = tol - inner || 1
  for (let i = 0; i < n; i++) {
    if (!removable[i]) continue
    const t = dist[i] <= inner ? 0 : Math.min(1, Math.max(0, (dist[i] - inner) / span))
    d[i * 4 + 3] = Math.min(d[i * 4 + 3], Math.round(255 * t))
  }
  if (opts.feather > 0) featherAlpha(d, width, height, opts.feather)
  ctx.putImageData(img, 0, 0)
}

// ---------- 테두리선 ----------

export const DEFAULT_OUTLINE = { enabled: false, width: 2, color: '#000000', position: 'outside' }

// 불투명 영역을 따라 테두리를 그린다.
// 바깥: 투명한 쪽에 (배경 제거 후 스티커 외곽선)
// 안쪽: 불투명한 쪽에 (불투명 이미지에는 캔버스 가장자리를 따라 액자 테두리)
export function applyOutline(ctx, width, height, opts = {}) {
  const r = Math.max(0, opts.width || 0)
  if (r <= 0) return
  const pos = opts.position || 'outside'
  const outR = pos === 'inside' ? 0 : pos === 'center' ? r / 2 : r
  const inR = pos === 'outside' ? 0 : pos === 'center' ? r / 2 : r
  const [cr, cg, cb] = hexToRgb(opts.color, [0, 0, 0])

  const img = ctx.getImageData(0, 0, width, height)
  const d = img.data
  const n = width * height
  const opaque = new Uint8Array(n)
  for (let i = 0; i < n; i++) opaque[i] = d[i * 4 + 3] >= 128 ? 1 : 0

  if (outR > 0) {
    const grid = new Float64Array(n)
    for (let i = 0; i < n; i++) grid[i] = opaque[i] ? 0 : EDT_INF
    edt2d(grid, width, height)
    for (let i = 0; i < n; i++) {
      if (opaque[i]) continue
      const cov = Math.min(1, Math.max(0, outR + 0.5 - Math.sqrt(grid[i])))
      if (cov <= 0) continue
      // 테두리 위에 원본을 얹는 합성 (source-over)
      const j = i * 4
      const sa = d[j + 3] / 255
      const oa = cov
      const ra = sa + oa * (1 - sa)
      if (ra <= 0) continue
      d[j] = Math.round((d[j] * sa + cr * oa * (1 - sa)) / ra)
      d[j + 1] = Math.round((d[j + 1] * sa + cg * oa * (1 - sa)) / ra)
      d[j + 2] = Math.round((d[j + 2] * sa + cb * oa * (1 - sa)) / ra)
      d[j + 3] = Math.round(ra * 255)
    }
  }

  if (inR > 0) {
    const grid = new Float64Array(n)
    for (let i = 0; i < n; i++) grid[i] = opaque[i] ? EDT_INF : 0
    edt2d(grid, width, height)
    for (let i = 0; i < n; i++) {
      if (!opaque[i]) continue
      const x = i % width
      const y = (i / width) | 0
      // 캔버스 밖도 투명한 것으로 간주 (불투명 이미지의 액자 테두리)
      const edge = Math.min(x + 1, y + 1, width - x, height - y)
      const dist = Math.min(Math.sqrt(grid[i]), edge)
      const cov = Math.min(1, Math.max(0, inR + 0.5 - dist))
      if (cov <= 0) continue
      const j = i * 4
      d[j] = Math.round(d[j] * (1 - cov) + cr * cov)
      d[j + 1] = Math.round(d[j + 1] * (1 - cov) + cg * cov)
      d[j + 2] = Math.round(d[j + 2] * (1 - cov) + cb * cov)
    }
  }
  ctx.putImageData(img, 0, 0)
}

// ---------- 픽셀화 필터 ----------

export const PIXEL_PALETTES = {
  none: { label: '원본 색상 유지' },
  auto: { label: '자동 추출 (색상 수 지정)' },
  bw: { label: '흑백' },
  gameboy: {
    label: '게임보이 (4색)',
    colors: [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]],
  },
  cga: {
    label: 'CGA (4색)',
    colors: [[0, 0, 0], [85, 255, 255], [255, 85, 255], [255, 255, 255]],
  },
  nes: {
    label: '레트로 8색',
    colors: [
      [0, 0, 0], [255, 255, 255], [216, 40, 0], [76, 220, 72],
      [0, 120, 248], [252, 216, 0], [128, 64, 0], [140, 140, 140],
    ],
  },
}

export const DEFAULT_PIXEL = { pixelSize: 8, palette: 'none', colors: 16, dither: false }

const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b

function avgColor(box) {
  let r = 0
  let g = 0
  let b = 0
  for (const p of box) {
    r += p[0]
    g += p[1]
    b += p[2]
  }
  const n = box.length || 1
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]
}

// median cut: 가장 넓게 퍼진 채널 기준으로 상자를 반복 분할해 대표색 추출
function medianCut(pts, count) {
  if (!pts.length) return [[0, 0, 0]]
  let boxes = [pts]
  while (boxes.length < count) {
    let bi = -1
    let bestRange = 0
    let bestCh = 0
    boxes.forEach((box, i) => {
      if (box.length < 2) return
      for (let ch = 0; ch < 3; ch++) {
        let min = Infinity
        let max = -Infinity
        for (const p of box) {
          if (p[ch] < min) min = p[ch]
          if (p[ch] > max) max = p[ch]
        }
        if (max - min > bestRange) {
          bestRange = max - min
          bi = i
          bestCh = ch
        }
      }
    })
    if (bi < 0 || bestRange <= 0) break
    const box = boxes[bi]
    box.sort((a, b) => a[bestCh] - b[bestCh])
    const mid = box.length >> 1
    boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid))
  }
  return boxes.filter((b) => b.length).map(avgColor)
}

function nearestColor(palette, r, g, b) {
  let best = palette[0]
  let bestD = Infinity
  for (const c of palette) {
    const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2
    if (d < bestD) {
      bestD = d
      best = c
    }
  }
  return best
}

function buildPalette(grid, cells, opts) {
  const key = opts.palette || 'none'
  if (key === 'none') return null
  const fixed = PIXEL_PALETTES[key]?.colors
  if (fixed) return fixed
  const count = Math.max(2, Math.min(64, Math.round(opts.colors || 16)))
  if (key === 'bw') {
    return Array.from({ length: count }, (_, i) => {
      const v = Math.round((i * 255) / (count - 1))
      return [v, v, v]
    })
  }
  const pts = []
  for (let i = 0; i < cells; i++) {
    if (grid[i * 4 + 3] >= 128) pts.push([grid[i * 4], grid[i * 4 + 1], grid[i * 4 + 2]])
  }
  return medianCut(pts, count)
}

// 캔버스를 제자리에서 픽셀화 (블록 평균 → 팔레트 양자화 → 디더링 → 블록 확장)
export function applyPixelate(ctx, width, height, opts = {}) {
  const size = Math.max(1, Math.round(opts.pixelSize || 1))
  const paletteKey = opts.palette || 'none'
  if (size <= 1 && paletteKey === 'none') return

  const img = ctx.getImageData(0, 0, width, height)
  const d = img.data
  const gw = Math.ceil(width / size)
  const gh = Math.ceil(height / size)
  const grid = new Float32Array(gw * gh * 4)

  // 1) 블록 평균 (투명 픽셀이 색을 어둡게 끌지 않도록 알파 가중 평균)
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const x1 = Math.min(width, gx * size + size)
      const y1 = Math.min(height, gy * size + size)
      let r = 0
      let g = 0
      let b = 0
      let sumA = 0
      let n = 0
      for (let y = gy * size; y < y1; y++) {
        for (let x = gx * size; x < x1; x++) {
          const i = (y * width + x) * 4
          const a = d[i + 3]
          r += d[i] * a
          g += d[i + 1] * a
          b += d[i + 2] * a
          sumA += a
          n++
        }
      }
      const gi = (gy * gw + gx) * 4
      if (sumA > 0) {
        grid[gi] = r / sumA
        grid[gi + 1] = g / sumA
        grid[gi + 2] = b / sumA
      }
      // 픽셀아트답게 알파는 이진화
      grid[gi + 3] = n && sumA / n >= 128 ? 255 : 0
    }
  }

  // 2) 팔레트 매핑 (+ Floyd–Steinberg 디더링)
  const palette = buildPalette(grid, gw * gh, opts)
  if (palette) {
    if (paletteKey === 'bw') {
      for (let i = 0; i < gw * gh; i++) {
        const v = lum(grid[i * 4], grid[i * 4 + 1], grid[i * 4 + 2])
        grid[i * 4] = v
        grid[i * 4 + 1] = v
        grid[i * 4 + 2] = v
      }
    }
    const spread = (gi, er, eg, eb, f) => {
      grid[gi] += er * f
      grid[gi + 1] += eg * f
      grid[gi + 2] += eb * f
    }
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const gi = (gy * gw + gx) * 4
        if (grid[gi + 3] < 128) continue
        const or_ = grid[gi]
        const og = grid[gi + 1]
        const ob = grid[gi + 2]
        const c = nearestColor(palette, or_, og, ob)
        grid[gi] = c[0]
        grid[gi + 1] = c[1]
        grid[gi + 2] = c[2]
        if (!opts.dither) continue
        const er = or_ - c[0]
        const eg = og - c[1]
        const eb = ob - c[2]
        if (gx + 1 < gw) spread(gi + 4, er, eg, eb, 7 / 16)
        if (gy + 1 < gh) {
          const below = ((gy + 1) * gw + gx) * 4
          if (gx > 0) spread(below - 4, er, eg, eb, 3 / 16)
          spread(below, er, eg, eb, 5 / 16)
          if (gx + 1 < gw) spread(below + 4, er, eg, eb, 1 / 16)
        }
      }
    }
  }

  // 3) 블록을 다시 펼쳐 쓰기
  const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v))
  for (let y = 0; y < height; y++) {
    const gy = (y / size) | 0
    for (let x = 0; x < width; x++) {
      const gi = (gy * gw + ((x / size) | 0)) * 4
      const i = (y * width + x) * 4
      d[i] = clamp255(grid[gi])
      d[i + 1] = clamp255(grid[gi + 1])
      d[i + 2] = clamp255(grid[gi + 2])
      d[i + 3] = grid[gi + 3]
    }
  }
  ctx.putImageData(img, 0, 0)
}

async function imageElementToBlob(img, w0, h0, opts = {}) {
  const { format = 'png', quality = 0.92 } = opts
  const [w, h] = computeOutputSize(w0, h0, opts)
  const width = Math.max(1, Math.round(w))
  const height = Math.max(1, Math.round(h))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, width, height)

  // 배경 제거 → 픽셀화 → 테두리선 순으로 적용
  if (opts.bgRemove?.enabled) applyBackgroundRemoval(ctx, width, height, opts.bgRemove)
  if (opts.pixel) applyPixelate(ctx, width, height, opts.pixel)
  if (opts.outline?.enabled) applyOutline(ctx, width, height, opts.outline)

  // 알파 채널이 없는 포맷은 마지막에 흰 배경을 뒤에 깐다
  if (format === 'jpeg' || format === 'jpg' || format === 'pdf') {
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'
  }

  if (format === 'pdf') {
    const jpeg = await canvasToBlob(canvas, 'image/jpeg', quality)
    return jpegToPdfBlob(new Uint8Array(await jpeg.arrayBuffer()), width, height)
  }
  return canvasToBlob(canvas, RASTER_MIME[format] || 'image/png', quality)
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('canvas.toBlob returned null'))),
      mime,
      quality
    )
  })
}

function loadRasterImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('이미지를 로드할 수 없습니다'))
    }
    img.src = url
  })
}

// JPEG 바이트를 단일 페이지 PDF(1px = 1pt)로 감싼다 — 외부 라이브러리 불필요
export function jpegToPdfBlob(jpegBytes, width, height) {
  const enc = new TextEncoder()
  const parts = []
  const offsets = []
  let offset = 0
  const push = (data) => {
    const b = typeof data === 'string' ? enc.encode(data) : data
    parts.push(b)
    offset += b.length
  }
  const beginObj = (n) => {
    offsets[n] = offset
    push(`${n} 0 obj\n`)
  }

  push('%PDF-1.4\n')
  beginObj(1)
  push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  beginObj(2)
  push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n')
  beginObj(3)
  push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
    '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
  )
  beginObj(4)
  push(
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ` +
    `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  )
  push(jpegBytes)
  push('\nendstream\nendobj\n')
  const content = `q\n${width} 0 0 ${height} 0 0 cm\n/Im0 Do\nQ\n`
  beginObj(5)
  push(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`)

  const xrefStart = offset
  push(
    'xref\n0 6\n0000000000 65535 f \n' +
    [1, 2, 3, 4, 5].map((n) => String(offsets[n]).padStart(10, '0') + ' 00000 n \n').join('')
  )
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`)
  return new Blob(parts, { type: 'application/pdf' })
}

function loadSvgImage(svgText, dims) {
  // width/height 속성이 없는 SVG는 브라우저에서 크기가 0이 될 수 있어 주입한다
  if (dims.width && dims.height && !/<svg[^>]*\swidth=/.test(svgText)) {
    svgText = svgText.replace(/<svg/, `<svg width="${dims.width}" height="${dims.height}"`)
  }
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgText], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('SVG 이미지를 로드할 수 없습니다'))
    }
    img.src = url
  })
}

export function extractSvgSize(svgText) {
  const widthMatch = svgText.match(/<svg[^>]*\swidth="([\d.]+)/)
  const heightMatch = svgText.match(/<svg[^>]*\sheight="([\d.]+)/)
  if (widthMatch && heightMatch) {
    return { width: parseFloat(widthMatch[1]), height: parseFloat(heightMatch[1]) }
  }
  const viewBoxMatch = svgText.match(/viewBox="[\d.\s-]*?\s+([\d.]+)\s+([\d.]+)"/)
  if (viewBoxMatch) {
    return { width: parseFloat(viewBoxMatch[1]), height: parseFloat(viewBoxMatch[2]) }
  }
  return { width: null, height: null }
}

export function isSvgFile(file) {
  return file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')
}

export function isRasterFile(file) {
  return /\.(png|jpe?g|gif|bmp|webp)$/i.test(file.name)
}

// SVG 포함 모든 입력 이미지 (imageToRaster 로 변환 가능)
export function isImageFile(file) {
  return isSvgFile(file) || isRasterFile(file)
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function formatBytes(n) {
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
  return (n / 1024 / 1024).toFixed(2) + ' MB'
}
