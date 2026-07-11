import paper from 'paper/dist/paper-core'
import { parsePathD } from './pathUtils'
import { shapeToD, shapeToPathShape, autoName, newId } from './model'

let inited = false
function ensurePaper() {
  if (!inited) {
    paper.setup(new paper.Size(1, 1))
    inited = true
  }
}

function toPaperPath(shape) {
  const p = shapeToPathShape(shape)
  if (!p) return null
  const d = shapeToD(p)
  if (!d) return null
  return new paper.CompoundPath({ pathData: d, insert: false })
}

export const BOOLEAN_OPS = [
  { op: 'unite', label: '합치기' },
  { op: 'subtract', label: '빼기' },
  { op: 'intersect', label: '교차' },
  { op: 'exclude', label: '제외' },
]

// shapes: 문서 z-순서(아래→위)로 정렬된 선택 도형들.
// subtract 는 맨 아래 도형에서 나머지를 뺀다 (일러스트레이터 방식).
export function applyBoolean(shapes, op) {
  ensurePaper()
  const paths = shapes.map(toPaperPath)
  if (paths.some((p) => !p) || paths.length < 2) return null

  let result
  try {
    if (op === 'subtract') {
      let cutter = paths[1]
      for (let i = 2; i < paths.length; i++) {
        cutter = cutter.unite(paths[i], { insert: false })
      }
      result = paths[0].subtract(cutter, { insert: false })
    } else {
      result = paths[0]
      for (let i = 1; i < paths.length; i++) {
        result = result[op](paths[i], { insert: false })
      }
    }
    const d = result.pathData
    if (!d) return null
    const subpaths = parsePathD(d)
    if (!subpaths.length) return null
    const base = shapes[0]
    return {
      id: newId(),
      type: 'path',
      name: autoName('path'),
      visible: true,
      locked: false,
      rotation: 0,
      opacity: base.opacity,
      fill: base.fill === 'none' && base.stroke !== 'none' ? base.stroke : base.fill,
      stroke: base.stroke,
      strokeWidth: base.strokeWidth,
      subpaths,
    }
  } catch {
    return null
  } finally {
    paper.project?.clear()
  }
}
