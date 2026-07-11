import ImageTracer from 'imagetracerjs'

// 트레이싱 프리셋 (래스터 → SVG)
export const TRACE_PRESETS = {
  default: { label: '기본', options: { numberofcolors: 16, ltres: 1, qtres: 1, pathomit: 8 } },
  photo: { label: '사진 (상세)', options: { numberofcolors: 32, ltres: 0.5, qtres: 0.5, pathomit: 2 } },
  logo: { label: '로고 (단순)', options: { numberofcolors: 8, ltres: 2, qtres: 2, pathomit: 16 } },
  bw: { label: '흑백', options: { numberofcolors: 2, colorsampling: 0, ltres: 1, qtres: 1, pathomit: 8 } },
}

// Raster (PNG/JPG/...) -> SVG string
export function rasterToSvg(file, options = {}) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const opts = {
      ltres: 1,
      qtres: 1,
      pathomit: 8,
      numberofcolors: 16,
      ...options,
    }
    try {
      ImageTracer.imageToSVG(
        url,
        (svgstr) => {
          URL.revokeObjectURL(url)
          resolve(svgstr)
        },
        opts
      )
    } catch (e) {
      URL.revokeObjectURL(url)
      reject(e)
    }
  })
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

async function imageElementToBlob(img, w0, h0, opts = {}) {
  const { format = 'png', quality = 0.92 } = opts
  const [w, h] = computeOutputSize(w0, h0, opts)
  const width = Math.max(1, Math.round(w))
  const height = Math.max(1, Math.round(h))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  // 알파 채널이 없는 포맷은 흰 배경
  if (format === 'jpeg' || format === 'jpg' || format === 'pdf') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(img, 0, 0, width, height)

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
