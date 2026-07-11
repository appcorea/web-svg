import { parsePathD, subpathsToD, applyChainToD, transformPointByChain, chainScaleRotation } from './pathUtils'
import { createShape, shapeCenter } from './model'
import { isGradient, gradientId, gradientDefString, gradientMainColor } from './gradients'

// ---------- 내보내기 ----------

function escapeXml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function fillAttrValue(s) {
  return isGradient(s.fill) ? `url(#${gradientId(s.id)})` : s.fill
}

function styleAttrs(s) {
  let out = ` fill="${escapeXml(fillAttrValue(s))}"`
  if (s.stroke && s.stroke !== 'none') {
    out += ` stroke="${escapeXml(s.stroke)}" stroke-width="${s.strokeWidth}"`
  }
  if (s.opacity != null && s.opacity < 1) out += ` opacity="${s.opacity}"`
  return out
}

function rotAttr(s) {
  if (!s.rotation) return ''
  const c = shapeCenter(s)
  return ` transform="rotate(${+s.rotation.toFixed(2)} ${+c.x.toFixed(2)} ${+c.y.toFixed(2)})"`
}

const fmt = (n) => +Number(n).toFixed(2)

export function shapeToSvgElement(s) {
  switch (s.type) {
    case 'path':
      return `<path d="${subpathsToD(s.subpaths)}"${styleAttrs(s)}/>`
    case 'rect':
      return `<rect x="${fmt(s.x)}" y="${fmt(s.y)}" width="${fmt(s.w)}" height="${fmt(s.h)}"${s.rx ? ` rx="${fmt(s.rx)}"` : ''}${styleAttrs(s)}${rotAttr(s)}/>`
    case 'ellipse':
      return `<ellipse cx="${fmt(s.cx)}" cy="${fmt(s.cy)}" rx="${fmt(s.rx)}" ry="${fmt(s.ry)}"${styleAttrs(s)}${rotAttr(s)}/>`
    case 'line':
      return `<line x1="${fmt(s.x1)}" y1="${fmt(s.y1)}" x2="${fmt(s.x2)}" y2="${fmt(s.y2)}" stroke="${escapeXml(s.stroke === 'none' ? '#000' : s.stroke)}" stroke-width="${s.strokeWidth}"${s.opacity < 1 ? ` opacity="${s.opacity}"` : ''}/>`
    case 'text':
      return `<text x="${fmt(s.x)}" y="${fmt(s.y)}" font-size="${s.fontSize}" font-family="${escapeXml(s.fontFamily)}"${s.fontWeight !== 'normal' ? ` font-weight="${s.fontWeight}"` : ''}${styleAttrs(s)}${rotAttr(s)}>${escapeXml(s.text)}</text>`
    case 'image':
      return `<image x="${fmt(s.x)}" y="${fmt(s.y)}" width="${fmt(s.w)}" height="${fmt(s.h)}" href="${escapeXml(s.href)}" preserveAspectRatio="none"${s.opacity < 1 ? ` opacity="${s.opacity}"` : ''}${rotAttr(s)}/>`
    default:
      return ''
  }
}

export function exportSvg(doc, { includeHidden = false } = {}) {
  const shapes = doc.shapes.filter((s) => includeHidden || s.visible)

  const defs = shapes
    .filter((s) => isGradient(s.fill))
    .map((s) => '    ' + gradientDefString(gradientId(s.id), s.fill))
    .join('\n')

  // 연속한 동일 groupId 도형은 <g> 로 감싼다
  const lines = []
  let i = 0
  while (i < shapes.length) {
    const s = shapes[i]
    if (s.groupId) {
      const gid = s.groupId
      const members = []
      while (i < shapes.length && shapes[i].groupId === gid) {
        members.push(shapes[i])
        i++
      }
      lines.push('  <g>')
      for (const m of members) lines.push('    ' + shapeToSvgElement(m))
      lines.push('  </g>')
    } else {
      lines.push('  ' + shapeToSvgElement(s))
      i++
    }
  }

  const defsBlock = defs ? `  <defs>\n${defs}\n  </defs>\n` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}">\n${defsBlock}${lines.join('\n')}\n</svg>\n`
}

// ---------- 불러오기 ----------

const SKIP_TAGS = new Set([
  'defs', 'clipPath', 'mask', 'marker', 'pattern', 'linearGradient', 'radialGradient',
  'style', 'metadata', 'title', 'desc', 'symbol', 'filter', 'script', 'foreignObject',
])
const CONTAINER_TAGS = new Set(['svg', 'g', 'a', 'switch'])

function parseStyleAttr(el) {
  const out = {}
  const style = el.getAttribute('style')
  if (!style) return out
  for (const part of style.split(';')) {
    const i = part.indexOf(':')
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim()
  }
  return out
}

function styleOf(el, prop, inherited) {
  const styleMap = parseStyleAttr(el)
  const v = styleMap[prop] ?? el.getAttribute(prop)
  if (v != null && v !== '' && v !== 'inherit') return v
  return inherited
}

function numAttr(el, name, def = 0) {
  const v = parseFloat(el.getAttribute(name))
  return Number.isFinite(v) ? v : def
}

// 문서 내 그라디언트 정의 수집 (href 1단계 상속 지원)
function collectGradients(root) {
  const raw = new Map()
  for (const el of root.querySelectorAll('linearGradient, radialGradient')) {
    const id = el.getAttribute('id')
    if (!id) continue
    const stops = [...el.querySelectorAll('stop')].map((st) => {
      const styleMap = parseStyleAttr(st)
      let offset = st.getAttribute('offset') || '0'
      offset = offset.endsWith('%') ? parseFloat(offset) / 100 : parseFloat(offset) || 0
      const color = styleMap['stop-color'] || st.getAttribute('stop-color') || '#000'
      return { offset: Math.max(0, Math.min(1, offset)), color }
    })
    const href = el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
    raw.set(id, { el, stops, href: href ? href.replace('#', '') : null })
  }
  const grads = new Map()
  for (const [id, r] of raw) {
    let stops = r.stops
    if (!stops.length && r.href && raw.has(r.href)) stops = raw.get(r.href).stops
    if (!stops.length) continue
    const isRadial = r.el.tagName.toLowerCase() === 'radialgradient'
    let angle = 0
    if (!isRadial) {
      const pct = (v, def) => {
        if (v == null || v === '') return def
        return String(v).endsWith('%') ? parseFloat(v) / 100 : parseFloat(v)
      }
      const x1 = pct(r.el.getAttribute('x1'), 0)
      const y1 = pct(r.el.getAttribute('y1'), 0)
      const x2 = pct(r.el.getAttribute('x2'), 1)
      const y2 = pct(r.el.getAttribute('y2'), 0)
      angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
    }
    grads.set(id, { kind: isRadial ? 'radial' : 'linear', angle, stops })
  }
  return grads
}

function normPaint(v, fallback, grads) {
  if (v == null) return fallback
  if (isGradient(v)) return v
  if (v === 'transparent') return 'none'
  if (v === 'currentColor') return '#000000'
  const m = String(v).match(/^url\(['"]?#([^'")]+)['"]?\)/)
  if (m) {
    const g = grads?.get(m[1])
    return g ? structuredClone(g) : '#94a3b8'
  }
  return v
}

function elementToD(el) {
  const tag = el.tagName.toLowerCase()
  switch (tag) {
    case 'path':
      return el.getAttribute('d') || null
    case 'rect': {
      const x = numAttr(el, 'x')
      const y = numAttr(el, 'y')
      const w = numAttr(el, 'width')
      const h = numAttr(el, 'height')
      if (!w || !h) return null
      let rx = numAttr(el, 'rx', NaN)
      let ry = numAttr(el, 'ry', NaN)
      if (Number.isNaN(rx)) rx = Number.isNaN(ry) ? 0 : ry
      if (Number.isNaN(ry)) ry = rx
      rx = Math.min(rx, w / 2)
      ry = Math.min(ry, h / 2)
      if (rx > 0 && ry > 0) {
        return (
          `M ${x + rx} ${y} L ${x + w - rx} ${y} A ${rx} ${ry} 0 0 1 ${x + w} ${y + ry} ` +
          `L ${x + w} ${y + h - ry} A ${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h} ` +
          `L ${x + rx} ${y + h} A ${rx} ${ry} 0 0 1 ${x} ${y + h - ry} ` +
          `L ${x} ${y + ry} A ${rx} ${ry} 0 0 1 ${x + rx} ${y} Z`
        )
      }
      return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`
    }
    case 'circle': {
      const cx = numAttr(el, 'cx')
      const cy = numAttr(el, 'cy')
      const r = numAttr(el, 'r')
      if (!r) return null
      return `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`
    }
    case 'ellipse': {
      const cx = numAttr(el, 'cx')
      const cy = numAttr(el, 'cy')
      const rx = numAttr(el, 'rx')
      const ry = numAttr(el, 'ry')
      if (!rx || !ry) return null
      return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`
    }
    case 'line':
      return `M ${numAttr(el, 'x1')} ${numAttr(el, 'y1')} L ${numAttr(el, 'x2')} ${numAttr(el, 'y2')}`
    case 'polygon':
    case 'polyline': {
      const pts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(parseFloat)
      if (pts.length < 4) return null
      let d = `M ${pts[0]} ${pts[1]}`
      for (let i = 2; i + 1 < pts.length; i += 2) d += ` L ${pts[i]} ${pts[i + 1]}`
      if (tag === 'polygon') d += ' Z'
      return d
    }
    default:
      return null
  }
}

let importGroupCounter = 0

export function importSvgString(text) {
  const parsed = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (parsed.querySelector('parsererror')) throw new Error('SVG 파싱 실패 — 올바른 SVG인지 확인하세요')
  const root = parsed.documentElement

  let width = parseFloat(root.getAttribute('width')) || 0
  let height = parseFloat(root.getAttribute('height')) || 0
  const vb = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(parseFloat)
  let offsetChain = ''
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
    if (!width || !height) {
      width = vb[2]
      height = vb[3]
    }
    if (vb[0] || vb[1]) offsetChain = `translate(${-vb[0]} ${-vb[1]})`
  }
  if (!width || !height) {
    width = 800
    height = 600
  }

  const grads = collectGradients(root)
  const shapes = []

  function walk(el, inh) {
    const tag = el.tagName?.toLowerCase?.()
    if (!tag || SKIP_TAGS.has(tag)) return
    if (el.getAttribute?.('display') === 'none') return

    const ownTransform = el.getAttribute('transform') || ''
    const chain = [inh.chain, ownTransform].filter(Boolean).join(' ')
    const strokeRaw = normPaint(styleOf(el, 'stroke', inh.stroke), 'none', grads)
    const style = {
      fill: normPaint(styleOf(el, 'fill', inh.fill), '#000000', grads),
      stroke: isGradient(strokeRaw) ? gradientMainColor(strokeRaw) : strokeRaw,
      strokeWidth: parseFloat(styleOf(el, 'stroke-width', inh.strokeWidth)) || 1,
      opacity: (parseFloat(styleOf(el, 'opacity', 1)) || 1) * inh.opacity,
    }

    if (CONTAINER_TAGS.has(tag)) {
      let groupId = inh.groupId
      if (tag === 'g' && !groupId) {
        importGroupCounter += 1
        groupId = 'gimp' + importGroupCounter
      }
      for (const child of el.children) {
        walk(child, { ...style, chain, groupId })
      }
      return
    }

    if (tag === 'text') {
      const x = numAttr(el, 'x')
      const y = numAttr(el, 'y')
      const p = transformPointByChain(x, y, chain)
      const sr = chainScaleRotation(chain)
      const fontSize = (parseFloat(styleOf(el, 'font-size', 16)) || 16) * ((sr.sx + sr.sy) / 2)
      shapes.push(
        createShape('text', { x: p.x, y: p.y }, {
          text: el.textContent.trim(),
          fontSize,
          fontFamily: styleOf(el, 'font-family', 'sans-serif'),
          fontWeight: styleOf(el, 'font-weight', 'normal'),
          rotation: Math.abs(sr.rotation) > 0.01 ? sr.rotation : 0,
          fill: isGradient(style.fill) ? gradientMainColor(style.fill) : style.fill,
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
          opacity: Math.min(1, style.opacity),
          groupId: inh.groupId,
        })
      )
      return
    }

    if (tag === 'image') {
      const href = el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
      if (!href) return
      const p = transformPointByChain(numAttr(el, 'x'), numAttr(el, 'y'), chain)
      const sr = chainScaleRotation(chain)
      shapes.push(
        createShape('image', {
          x: p.x,
          y: p.y,
          w: numAttr(el, 'width', 100) * sr.sx,
          h: numAttr(el, 'height', 100) * sr.sy,
        }, {
          href,
          rotation: Math.abs(sr.rotation) > 0.01 ? sr.rotation : 0,
          opacity: Math.min(1, style.opacity),
          groupId: inh.groupId,
        })
      )
      return
    }

    let d = elementToD(el)
    if (!d) return
    d = applyChainToD(d, chain)
    const subpaths = parsePathD(d)
    if (!subpaths.length) return
    const isLine = tag === 'line' || tag === 'polyline'
    const sr = chainScaleRotation(chain)
    shapes.push(
      createShape('path', { subpaths }, {
        fill: isLine ? 'none' : style.fill,
        stroke: style.stroke,
        strokeWidth: style.strokeWidth * ((sr.sx + sr.sy) / 2 || 1),
        opacity: Math.min(1, style.opacity),
        groupId: inh.groupId,
      })
    )
  }

  for (const child of root.children) {
    walk(child, {
      fill: '#000000', stroke: 'none', strokeWidth: 1, opacity: 1,
      chain: offsetChain, groupId: undefined,
    })
  }

  return { width: Math.round(width), height: Math.round(height), shapes }
}
