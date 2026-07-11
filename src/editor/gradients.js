// fill 값: 'none' | '#rrggbb' | { kind:'linear'|'radial', angle, stops:[{offset, color}] }

export const isGradient = (v) => v != null && typeof v === 'object'

export function makeGradient(kind, baseColor = '#4f8cff') {
  return {
    kind,
    angle: 90,
    stops: [
      { offset: 0, color: baseColor },
      { offset: 1, color: '#ffffff' },
    ],
  }
}

// objectBoundingBox 기준 선형 그라디언트 좌표
export function linearCoords(angleDeg) {
  const r = ((angleDeg || 0) * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  return { x1: 0.5 - c / 2, y1: 0.5 - s / 2, x2: 0.5 + c / 2, y2: 0.5 + s / 2 }
}

export function gradientId(shapeId) {
  return `grad-${shapeId}`
}

export function fillPaint(shape) {
  return isGradient(shape.fill) ? `url(#${gradientId(shape.id)})` : shape.fill
}

// 내보내기용 <defs> 문자열
export function gradientDefString(id, g) {
  const stops = g.stops
    .map((s) => `<stop offset="${Math.round(s.offset * 100)}%" stop-color="${s.color}"/>`)
    .join('')
  if (g.kind === 'radial') {
    return `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5">${stops}</radialGradient>`
  }
  const c = linearCoords(g.angle)
  const f = (n) => +n.toFixed(4)
  return `<linearGradient id="${id}" x1="${f(c.x1)}" y1="${f(c.y1)}" x2="${f(c.x2)}" y2="${f(c.y2)}">${stops}</linearGradient>`
}

// 그라디언트 대표색 (단색 전환/불리언 등에 사용)
export function gradientMainColor(fill, fallback = '#4f8cff') {
  if (!isGradient(fill)) return fill === 'none' ? fallback : fill
  return fill.stops[0]?.color || fallback
}
