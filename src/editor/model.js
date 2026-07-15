import {
  parsePathD,
  subpathsBounds,
  subpathsToD,
  transformSubpaths,
  translateFn,
  scaleFn,
  rotateFn,
  applyChainToD,
} from './pathUtils'
import { tr } from '../i18n'

let counter = 0
export function newId() {
  counter += 1
  return 's' + Date.now().toString(36) + '_' + counter
}

const TYPE_NAMES = {
  rect: '사각형',
  ellipse: '원',
  line: '선',
  path: '패스',
  text: '텍스트',
  image: '이미지',
}
const nameCounters = {}

export function autoName(type) {
  nameCounters[type] = (nameCounters[type] || 0) + 1
  return `${tr(TYPE_NAMES[type] || type)} ${nameCounters[type]}`
}

export function createShape(type, geo = {}, style = {}) {
  const base = {
    id: newId(),
    type,
    name: autoName(type),
    visible: true,
    locked: false,
    rotation: 0,
    opacity: 1,
    fill: '#4f8cff',
    stroke: 'none',
    strokeWidth: 2,
  }
  if (type === 'text') {
    Object.assign(base, {
      text: tr('텍스트'),
      fontSize: 32,
      fontFamily: 'sans-serif',
      fontWeight: 'normal',
      fill: '#111827',
    })
  }
  if (type === 'line' || type === 'path') {
    base.fill = 'none'
    base.stroke = '#111827'
  }
  if (type === 'image') {
    base.fill = 'none'
  }
  return { ...base, ...style, ...geo }
}

let measureCtx = null
function measureTextWidth(shape) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d')
  measureCtx.font = `${shape.fontWeight || 'normal'} ${shape.fontSize}px ${shape.fontFamily || 'sans-serif'}`
  return measureCtx.measureText(shape.text || '').width
}

// 회전 미적용 로컬 바운딩 박스
export function localBounds(shape) {
  switch (shape.type) {
    case 'rect':
    case 'image':
      return { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
    case 'ellipse':
      return { x: shape.cx - shape.rx, y: shape.cy - shape.ry, w: shape.rx * 2, h: shape.ry * 2 }
    case 'line': {
      const x = Math.min(shape.x1, shape.x2)
      const y = Math.min(shape.y1, shape.y2)
      return { x, y, w: Math.abs(shape.x2 - shape.x1), h: Math.abs(shape.y2 - shape.y1) }
    }
    case 'text': {
      const w = measureTextWidth(shape)
      return { x: shape.x, y: shape.y - shape.fontSize * 0.8, w, h: shape.fontSize }
    }
    case 'path':
      return subpathsBounds(shape.subpaths) || { x: 0, y: 0, w: 0, h: 0 }
    default:
      return { x: 0, y: 0, w: 0, h: 0 }
  }
}

export function shapeCenter(shape) {
  const b = localBounds(shape)
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 }
}

// 회전 반영 바운딩 박스 (월드 기준)
export function renderedBounds(shape) {
  const b = localBounds(shape)
  if (!shape.rotation) return b
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 }
  const rot = rotateFn(shape.rotation, c.x, c.y)
  const corners = [
    rot(b.x, b.y),
    rot(b.x + b.w, b.y),
    rot(b.x, b.y + b.h),
    rot(b.x + b.w, b.y + b.h),
  ]
  const xs = corners.map((p) => p.x)
  const ys = corners.map((p) => p.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY }
}

export function unionBounds(boundsList) {
  const list = boundsList.filter(Boolean)
  if (!list.length) return null
  const minX = Math.min(...list.map((b) => b.x))
  const minY = Math.min(...list.map((b) => b.y))
  const maxX = Math.max(...list.map((b) => b.x + b.w))
  const maxY = Math.max(...list.map((b) => b.y + b.h))
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

export function translateShape(shape, dx, dy) {
  const s = { ...shape }
  switch (shape.type) {
    case 'rect':
    case 'image':
    case 'text':
      s.x = shape.x + dx
      s.y = shape.y + dy
      break
    case 'ellipse':
      s.cx = shape.cx + dx
      s.cy = shape.cy + dy
      break
    case 'line':
      s.x1 = shape.x1 + dx
      s.y1 = shape.y1 + dy
      s.x2 = shape.x2 + dx
      s.y2 = shape.y2 + dy
      break
    case 'path':
      s.subpaths = transformSubpaths(shape.subpaths, translateFn(dx, dy))
      break
  }
  return s
}

// (cx, cy) 기준 스케일. 회전된 도형은 중심 이동 + 크기 배율 근사.
export function scaleShapeFrom(shape, sx, sy, cx, cy) {
  const s = { ...shape }
  const f = scaleFn(sx, sy, cx, cy)
  switch (shape.type) {
    case 'rect':
    case 'image': {
      const p = f(shape.x, shape.y)
      s.x = Math.min(p.x, p.x + shape.w * sx)
      s.y = Math.min(p.y, p.y + shape.h * sy)
      s.w = Math.abs(shape.w * sx)
      s.h = Math.abs(shape.h * sy)
      break
    }
    case 'ellipse': {
      const p = f(shape.cx, shape.cy)
      s.cx = p.x
      s.cy = p.y
      s.rx = Math.abs(shape.rx * sx)
      s.ry = Math.abs(shape.ry * sy)
      break
    }
    case 'line': {
      const p1 = f(shape.x1, shape.y1)
      const p2 = f(shape.x2, shape.y2)
      s.x1 = p1.x
      s.y1 = p1.y
      s.x2 = p2.x
      s.y2 = p2.y
      break
    }
    case 'text': {
      const p = f(shape.x, shape.y)
      s.x = p.x
      s.y = p.y
      s.fontSize = Math.max(1, shape.fontSize * ((Math.abs(sx) + Math.abs(sy)) / 2))
      break
    }
    case 'path':
      s.subpaths = transformSubpaths(shape.subpaths, f)
      break
  }
  return s
}

// (cx, cy) 기준 회전. 패스/선은 좌표에 굽고, 나머지는 rotation 속성 사용.
export function rotateShapeFrom(shape, deg, cx, cy) {
  const f = rotateFn(deg, cx, cy)
  if (shape.type === 'path') {
    return { ...shape, subpaths: transformSubpaths(shape.subpaths, f) }
  }
  if (shape.type === 'line') {
    const p1 = f(shape.x1, shape.y1)
    const p2 = f(shape.x2, shape.y2)
    return { ...shape, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y }
  }
  const c0 = shapeCenter(shape)
  const c1 = f(c0.x, c0.y)
  const moved = translateShape(shape, c1.x - c0.x, c1.y - c0.y)
  moved.rotation = ((shape.rotation || 0) + deg) % 360
  return moved
}

// 도형 → d 문자열 (회전 미포함 로컬 지오메트리)
export function shapeToD(shape) {
  switch (shape.type) {
    case 'rect': {
      const { x, y, w, h } = shape
      const rx = Math.min(shape.rx || 0, w / 2, h / 2)
      if (rx > 0) {
        return (
          `M ${x + rx} ${y} L ${x + w - rx} ${y} A ${rx} ${rx} 0 0 1 ${x + w} ${y + rx} ` +
          `L ${x + w} ${y + h - rx} A ${rx} ${rx} 0 0 1 ${x + w - rx} ${y + h} ` +
          `L ${x + rx} ${y + h} A ${rx} ${rx} 0 0 1 ${x} ${y + h - rx} ` +
          `L ${x} ${y + rx} A ${rx} ${rx} 0 0 1 ${x + rx} ${y} Z`
        )
      }
      return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`
    }
    case 'ellipse': {
      const { cx, cy, rx, ry } = shape
      return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`
    }
    case 'line':
      return `M ${shape.x1} ${shape.y1} L ${shape.x2} ${shape.y2}`
    case 'path':
      return subpathsToD(shape.subpaths)
    default:
      return null
  }
}

// 도형을 패스 도형으로 변환 (회전을 좌표에 굽는다). id/스타일 유지.
export function shapeToPathShape(shape) {
  let d = shapeToD(shape)
  if (d == null) return null
  if (shape.rotation) {
    const c = shapeCenter(shape)
    d = applyChainToD(d, `rotate(${shape.rotation} ${c.x} ${c.y})`)
  }
  const subpaths = parsePathD(d)
  if (!subpaths.length) return null
  return {
    id: shape.id,
    type: 'path',
    name: shape.name,
    visible: shape.visible,
    locked: shape.locked,
    rotation: 0,
    opacity: shape.opacity,
    fill: shape.fill,
    stroke: shape.stroke,
    strokeWidth: shape.strokeWidth,
    subpaths,
  }
}

export function cloneShape(shape) {
  const c = structuredClone(shape)
  c.id = newId()
  return c
}

// 선택 id 목록을 그룹 단위로 확장
export function expandGroupIds(shapes, ids) {
  const gids = new Set(
    shapes.filter((s) => ids.includes(s.id) && s.groupId).map((s) => s.groupId)
  )
  if (!gids.size) return ids
  const out = new Set(ids)
  shapes.forEach((s) => {
    if (s.groupId && gids.has(s.groupId)) out.add(s.id)
  })
  return [...out]
}
