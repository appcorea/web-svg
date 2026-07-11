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

// SVG (File or string) -> raster Blob (png/jpeg/webp)
export async function svgToRaster(svgInput, { format = 'png', scale = 1, quality = 0.92 } = {}) {
  const svgText = typeof svgInput === 'string' ? svgInput : await svgInput.text()

  const dims = extractSvgSize(svgText)
  const img = await loadSvgImage(svgText, dims)

  const width = Math.max(1, Math.round((dims.width || img.naturalWidth || 512) * scale))
  const height = Math.max(1, Math.round((dims.height || img.naturalHeight || 512) * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (format === 'jpeg' || format === 'jpg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }

  ctx.drawImage(img, 0, 0, width, height)

  const mime = RASTER_MIME[format] || 'image/png'
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('canvas.toBlob returned null'))),
      mime,
      quality
    )
  })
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
