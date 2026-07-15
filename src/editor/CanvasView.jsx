import { useEffect, useMemo, useRef, useState } from 'react'
import {
  mkAnchor,
  dist,
  near,
  subpathsToD,
  nearestOnSubpaths,
  insertAnchorAt,
  toggleAnchorType,
  deleteAnchors,
  simplifyPoints,
  simplifySubpaths,
  trimStrokeSeam,
} from './pathUtils'
import {
  createShape,
  renderedBounds,
  unionBounds,
  translateShape,
  scaleShapeFrom,
  rotateShapeFrom,
  shapeCenter,
  expandGroupIds,
} from './model'
import { isGradient, gradientId, fillPaint, linearCoords } from './gradients'
import { useT } from '../i18n'

const HANDLE_CURSORS = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
  rot: 'grab',
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

const NODE_TOOLS = ['node', 'node-add', 'node-del']

function GradientDefs({ shapes }) {
  const grads = shapes.filter((s) => s.visible && isGradient(s.fill))
  if (!grads.length) return null
  return (
    <defs>
      {grads.map((s) => {
        const g = s.fill
        const id = gradientId(s.id)
        const stops = g.stops.map((st, i) => (
          <stop key={i} offset={st.offset} stopColor={st.color} />
        ))
        if (g.kind === 'radial') {
          return (
            <radialGradient key={id} id={id} cx="0.5" cy="0.5" r="0.5">
              {stops}
            </radialGradient>
          )
        }
        const c = linearCoords(g.angle)
        return (
          <linearGradient key={id} id={id} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2}>
            {stops}
          </linearGradient>
        )
      })}
    </defs>
  )
}

function ShapeNode({ s }) {
  const d = useMemo(
    () => (s.type === 'path' ? subpathsToD(s.subpaths) : null),
    [s.type, s.subpaths]
  )
  const common = {
    'data-id': s.id,
    opacity: s.opacity < 1 ? s.opacity : undefined,
    style: s.locked ? { pointerEvents: 'none' } : undefined,
  }
  const fill = fillPaint(s)
  let rot
  if (s.rotation) {
    const c = shapeCenter(s)
    rot = `rotate(${s.rotation} ${c.x} ${c.y})`
  }
  switch (s.type) {
    case 'rect':
      return (
        <rect {...common} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx || 0}
          fill={fill} stroke={s.stroke} strokeWidth={s.stroke !== 'none' ? s.strokeWidth : 0}
          transform={rot} />
      )
    case 'ellipse':
      return (
        <ellipse {...common} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry}
          fill={fill} stroke={s.stroke} strokeWidth={s.stroke !== 'none' ? s.strokeWidth : 0}
          transform={rot} />
      )
    case 'line':
      return (
        <line {...common} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2}
          stroke={s.stroke === 'none' ? '#111' : s.stroke} strokeWidth={s.strokeWidth} />
      )
    case 'path':
      return (
        <path {...common} d={d} fill={fill} stroke={s.stroke}
          strokeWidth={s.stroke !== 'none' ? s.strokeWidth : 0} />
      )
    case 'text':
      return (
        <text {...common} x={s.x} y={s.y} fontSize={s.fontSize} fontFamily={s.fontFamily}
          fontWeight={s.fontWeight} fill={s.fill}
          stroke={s.stroke !== 'none' ? s.stroke : undefined}
          strokeWidth={s.stroke !== 'none' ? s.strokeWidth : undefined}
          transform={rot} style={{ userSelect: 'none', ...(common.style || {}) }}>
          {s.text}
        </text>
      )
    case 'image':
      return (
        <image {...common} x={s.x} y={s.y} width={s.w} height={s.h} href={s.href}
          preserveAspectRatio="none" transform={rot} />
      )
    default:
      return null
  }
}

function SelectionOverlay({ bounds: b, k }) {
  const hs = 8 / k
  const handles = [
    ['nw', b.x, b.y],
    ['n', b.x + b.w / 2, b.y],
    ['ne', b.x + b.w, b.y],
    ['w', b.x, b.y + b.h / 2],
    ['e', b.x + b.w, b.y + b.h / 2],
    ['sw', b.x, b.y + b.h],
    ['s', b.x + b.w / 2, b.y + b.h],
    ['se', b.x + b.w, b.y + b.h],
  ]
  const rotY = b.y - 24 / k
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke="#4f8cff"
        strokeWidth={1 / k} strokeDasharray={`${4 / k} ${3 / k}`} pointerEvents="none" />
      <line x1={b.x + b.w / 2} y1={b.y} x2={b.x + b.w / 2} y2={rotY}
        stroke="#4f8cff" strokeWidth={1 / k} pointerEvents="none" />
      <circle cx={b.x + b.w / 2} cy={rotY} r={5 / k} fill="#fff" stroke="#4f8cff"
        strokeWidth={1.2 / k} data-handle="rot" cursor={HANDLE_CURSORS.rot} />
      {handles.map(([h, x, y]) => (
        <rect key={h} x={x - hs / 2} y={y - hs / 2} width={hs} height={hs}
          fill="#fff" stroke="#4f8cff" strokeWidth={1.2 / k}
          data-handle={h} cursor={HANDLE_CURSORS[h]} />
      ))}
    </g>
  )
}

function NodeOverlay({ shape, nodeSel, k }) {
  const d = useMemo(() => subpathsToD(shape.subpaths), [shape.subpaths])
  const as_ = 7 / k
  const isSel = (si, ai) => nodeSel.some((s) => s.si === si && s.ai === ai)
  const showHandles = (si, ai, n) =>
    isSel(si, ai) || isSel(si, (ai + 1) % n) || isSel(si, (ai - 1 + n) % n)
  return (
    <g>
      <path d={d} fill="none" stroke="#4f8cff" strokeWidth={1 / k} pointerEvents="none" />
      <path d={d} fill="none" stroke="transparent" strokeWidth={12 / k} data-nodepath="1" />
      {shape.subpaths.map((sp, si) => {
        const n = sp.anchors.length
        return sp.anchors.map((a, ai) => {
          const sel = isSel(si, ai)
          const show = showHandles(si, ai, n)
          const hasOut = !near(a.out.x, a.x) || !near(a.out.y, a.y)
          const hasIn = !near(a.in.x, a.x) || !near(a.in.y, a.y)
          return (
            <g key={si + ':' + ai}>
              {show && hasOut && (
                <>
                  <line x1={a.x} y1={a.y} x2={a.out.x} y2={a.out.y} stroke="#9ca3af"
                    strokeWidth={1 / k} pointerEvents="none" />
                  <circle cx={a.out.x} cy={a.out.y} r={3.5 / k} fill="#fff" stroke="#f59e0b"
                    strokeWidth={1.2 / k} data-hctl={`${si}:${ai}:out`} cursor="move" />
                </>
              )}
              {show && hasIn && (
                <>
                  <line x1={a.x} y1={a.y} x2={a.in.x} y2={a.in.y} stroke="#9ca3af"
                    strokeWidth={1 / k} pointerEvents="none" />
                  <circle cx={a.in.x} cy={a.in.y} r={3.5 / k} fill="#fff" stroke="#f59e0b"
                    strokeWidth={1.2 / k} data-hctl={`${si}:${ai}:in`} cursor="move" />
                </>
              )}
              <rect x={a.x - as_ / 2} y={a.y - as_ / 2} width={as_} height={as_}
                fill={sel ? '#4f8cff' : '#fff'} stroke="#4f8cff" strokeWidth={1.2 / k}
                data-anchor={`${si}:${ai}`} cursor="move" />
            </g>
          )
        })
      })}
    </g>
  )
}

function PenPreview({ draft, k }) {
  const d = useMemo(
    () => subpathsToD([{ anchors: draft.anchors, closed: false }]),
    [draft.anchors]
  )
  const last = draft.anchors[draft.anchors.length - 1]
  const first = draft.anchors[0]
  return (
    <g pointerEvents="none">
      <path d={d} fill="none" stroke="#4f8cff" strokeWidth={1.5 / k} />
      {draft.mouse && last && (
        <line x1={last.x} y1={last.y} x2={draft.mouse.x} y2={draft.mouse.y}
          stroke="#4f8cff" strokeWidth={1 / k} strokeDasharray={`${4 / k} ${3 / k}`} />
      )}
      {draft.anchors.map((a, i) => (
        <g key={i}>
          {(!near(a.out.x, a.x) || !near(a.out.y, a.y)) && (
            <>
              <line x1={a.x} y1={a.y} x2={a.out.x} y2={a.out.y} stroke="#9ca3af" strokeWidth={1 / k} />
              <line x1={a.x} y1={a.y} x2={a.in.x} y2={a.in.y} stroke="#9ca3af" strokeWidth={1 / k} />
              <circle cx={a.out.x} cy={a.out.y} r={3 / k} fill="#f59e0b" />
              <circle cx={a.in.x} cy={a.in.y} r={3 / k} fill="#f59e0b" />
            </>
          )}
          <rect x={a.x - 3.5 / k} y={a.y - 3.5 / k} width={7 / k} height={7 / k}
            fill={i === 0 ? '#22c55e' : '#fff'} stroke="#4f8cff" strokeWidth={1.2 / k} />
        </g>
      ))}
      {first && draft.anchors.length > 1 && draft.mouse && dist(draft.mouse, first) < 8 / k && (
        <circle cx={first.x} cy={first.y} r={7 / k} fill="none" stroke="#22c55e" strokeWidth={1.5 / k} />
      )}
    </g>
  )
}

export default function CanvasView({
  doc, onChange, selIds, setSelIds, tool, setTool,
  nodeSel, setNodeSel, view, setView, onSize, onStatus, penApiRef, active = true,
}) {
  const { t } = useT()
  const wrapRef = useRef(null)
  const svgRef = useRef(null)
  const dragRef = useRef(null)
  const [marquee, setMarquee] = useState(null)
  const [penDraft, setPenDraft] = useState(null)
  const [pencilPts, setPencilPts] = useState(null)
  const [createDraft, setCreateDraft] = useState(null)
  const [spaceHeld, setSpaceHeld] = useState(false)

  const viewRef = useRef(view)
  viewRef.current = view
  const penDraftRef = useRef(penDraft)
  penDraftRef.current = penDraft
  const docRef = useRef(doc)
  docRef.current = doc

  const selectedShapes = useMemo(
    () => doc.shapes.filter((s) => selIds.includes(s.id) && !s.locked && s.visible),
    [doc.shapes, selIds]
  )
  const selBounds = useMemo(
    () => unionBounds(selectedShapes.map(renderedBounds)),
    [selectedShapes]
  )
  const nodeShape =
    NODE_TOOLS.includes(tool) && selIds.length === 1
      ? doc.shapes.find((s) => s.id === selIds[0] && s.type === 'path' && !s.locked)
      : null

  // ---- 좌표 변환 ----
  function worldPt(e) {
    const r = wrapRef.current.getBoundingClientRect()
    const v = viewRef.current
    return { x: (e.clientX - r.left - v.x) / v.scale, y: (e.clientY - r.top - v.y) / v.scale }
  }

  // ---- 크기 관찰 ----
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      onSize?.({ w: el.clientWidth, h: el.clientHeight })
    })
    ro.observe(el)
    onSize?.({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- 휠 줌 ----
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const onWheel = (e) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      setView((v) => {
        const factor = Math.exp(-e.deltaY * 0.0015)
        const k = clamp(v.scale * factor, 0.05, 32)
        const wx = (mx - v.x) / v.scale
        const wy = (my - v.y) / v.scale
        return { x: mx - wx * k, y: my - wy * k, scale: k }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [setView])

  // ---- 스페이스 팬 ----
  useEffect(() => {
    const isTyping = (e) =>
      /^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable
    if (!active) {
      setSpaceHeld(false)
      return
    }
    const down = (e) => {
      if (e.code === 'Space' && !isTyping(e)) {
        setSpaceHeld(true)
        e.preventDefault()
      }
    }
    const up = (e) => {
      if (e.code === 'Space') setSpaceHeld(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [active])

  // ---- 펜 포인트 언두/리두 ----
  const penRedoRef = useRef([])

  function penUndo() {
    const draft = penDraftRef.current
    if (!draft || !draft.anchors.length) return false
    penRedoRef.current.push(draft.anchors[draft.anchors.length - 1])
    const anchors = draft.anchors.slice(0, -1)
    if (!anchors.length) setPenDraft(null)
    else setPenDraft({ ...draft, anchors })
    return true
  }

  function penRedo() {
    const stack = penRedoRef.current
    if (!stack.length || tool !== 'pen') return false
    const a = stack.pop()
    const draft = penDraftRef.current
    if (!draft) setPenDraft({ anchors: [a], mouse: null })
    else setPenDraft({ ...draft, anchors: [...draft.anchors, a] })
    return true
  }

  if (penApiRef) {
    penApiRef.current = {
      active: tool === 'pen' && (!!penDraft || penRedoRef.current.length > 0),
      undo: penUndo,
      redo: penRedo,
    }
  }

  // ---- 펜 완료/취소 ----
  function finalizePen(closed) {
    const draft = penDraftRef.current
    setPenDraft(null)
    penRedoRef.current = []
    if (!draft || draft.anchors.length < 2) return
    const shape = createShape('path', { subpaths: [{ anchors: draft.anchors, closed }] })
    const next = { ...docRef.current, shapes: [...docRef.current.shapes, shape] }
    onChange(next, { commit: true, opKey: 'pen' })
    setSelIds([shape.id])
  }

  useEffect(() => {
    if (!penDraft || !active) return
    const onKey = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        finalizePen(false)
      } else if (e.key === 'Escape') {
        setPenDraft(null)
        penRedoRef.current = []
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [penDraft == null, active])

  useEffect(() => {
    if (tool !== 'pen' && penDraftRef.current) finalizePen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool])

  // ---- 상태 힌트 ----
  useEffect(() => {
    const hints = {
      select: 'V 선택 — 드래그로 이동, 핸들로 크기/회전, 더블클릭=노드 편집, Shift=다중선택',
      node: 'A 노드 — 앵커/핸들 드래그, 빈 곳 드래그=범위 선택(Shift=추가/해제 토글), 더블클릭: 세그먼트=앵커 추가·앵커=코너/곡선 토글, Del=삭제',
      'node-add': '⊕ 앵커 추가 — 패스 윤곽선을 클릭하면 그 지점에 앵커가 추가됩니다',
      'node-del': '⊖ 앵커 삭제 — 앵커를 클릭하면 삭제됩니다',
      pen: 'P 펜 — 클릭=직선, 드래그=곡선, 첫 점 클릭=닫기, Enter=완료, Esc=취소',
      pencil: 'N 연필 — 드래그로 자유곡선, 시작점 근처(초록 원 표시)에서 놓으면 닫힌 패스',
      rect: 'R 사각형 — 드래그로 그리기 (Shift=정사각형)',
      ellipse: 'E 원 — 드래그로 그리기 (Shift=정원)',
      line: 'L 선 — 드래그로 그리기 (Shift=45° 스냅)',
      text: 'T 텍스트 — 캔버스를 클릭해 추가, 우측 패널에서 내용 수정',
    }
    onStatus?.(hints[tool] ? t(hints[tool]) : '')
  }, [tool, onStatus, t])

  // ---- 도형 수정 헬퍼 ----
  function replaceShapes(base, replaced, opts) {
    const map = new Map(replaced.map((s) => [s.id, s]))
    const next = { ...base, shapes: base.shapes.map((s) => map.get(s.id) || s) }
    onChange(next, opts)
    return next
  }

  // ---- 포인터 다운 ----
  function onPointerDown(e) {
    const svg = svgRef.current
    if (e.button === 1 || (e.button === 0 && spaceHeld)) {
      dragRef.current = { mode: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y }
      svg.setPointerCapture(e.pointerId)
      e.preventDefault()
      return
    }
    if (e.button !== 0) return
    svg.setPointerCapture(e.pointerId)
    const pt = worldPt(e)
    const target = e.target
    const handle = target.getAttribute?.('data-handle')
    const anchorAttr = target.getAttribute?.('data-anchor')
    const hctlAttr = target.getAttribute?.('data-hctl')
    const hitId = target.closest?.('[data-id]')?.getAttribute('data-id')

    if (tool === 'select') {
      if (handle === 'rot' && selBounds) {
        const c = { x: selBounds.x + selBounds.w / 2, y: selBounds.y + selBounds.h / 2 }
        dragRef.current = {
          mode: 'rotate', c,
          a0: Math.atan2(pt.y - c.y, pt.x - c.x),
          origShapes: structuredClone(selectedShapes),
        }
        return
      }
      if (handle && selBounds) {
        dragRef.current = {
          mode: 'scale', handle, b: selBounds,
          origShapes: structuredClone(selectedShapes),
        }
        return
      }
      if (hitId) {
        const shape = doc.shapes.find((s) => s.id === hitId)
        if (shape && !shape.locked) {
          if (e.shiftKey) {
            const next = selIds.includes(hitId)
              ? selIds.filter((i) => i !== hitId)
              : expandGroupIds(doc.shapes, [...selIds, hitId])
            setSelIds(next)
            return
          }
          const ids = selIds.includes(hitId)
            ? selIds
            : expandGroupIds(doc.shapes, [hitId])
          if (!selIds.includes(hitId)) setSelIds(ids)
          const moving = doc.shapes.filter((s) => ids.includes(s.id) && !s.locked)
          dragRef.current = {
            mode: 'move', start: pt, origShapes: structuredClone(moving), moved: false,
          }
          return
        }
      }
      dragRef.current = { mode: 'marquee', start: pt, shift: e.shiftKey }
      setMarquee({ x: pt.x, y: pt.y, w: 0, h: 0 })
      return
    }

    if (tool === 'node-add' || tool === 'node-del') {
      if (nodeShape) {
        if (tool === 'node-del' && anchorAttr) {
          const subpaths = deleteAnchors(nodeShape.subpaths, new Set([anchorAttr]))
          setNodeSel([])
          if (!subpaths.length) {
            onChange(
              { ...docRef.current, shapes: docRef.current.shapes.filter((x) => x.id !== nodeShape.id) },
              { commit: true, opKey: 'delete-anchor' }
            )
            setSelIds([])
          } else {
            replaceShapes(docRef.current, [{ ...nodeShape, subpaths }], {
              commit: true, opKey: 'delete-anchor',
            })
          }
          return
        }
        if (tool === 'node-add' && !anchorAttr && !hctlAttr) {
          const hit = nearestOnSubpaths(nodeShape.subpaths, pt)
          if (hit && hit.d < 12 / viewRef.current.scale) {
            const res = insertAnchorAt(nodeShape.subpaths, hit.si, hit.ai, hit.t)
            replaceShapes(docRef.current, [{ ...nodeShape, subpaths: res.subpaths }], {
              commit: true, opKey: 'insert-anchor',
            })
            setNodeSel([{ si: hit.si, ai: res.index }])
            return
          }
        }
      }
      // 대상 패스 선택
      if (hitId) {
        const shape = docRef.current.shapes.find((s) => s.id === hitId)
        if (shape && !shape.locked && !selIds.includes(hitId)) {
          setSelIds([hitId])
          setNodeSel([])
          if (shape.type !== 'path') {
            onStatus?.(t('앵커 편집은 패스만 가능합니다 — 우측 패널의 "패스로 변환"을 사용하세요'))
          }
        }
      }
      return
    }

    if (tool === 'node') {
      if (anchorAttr && nodeShape) {
        const [si, ai] = anchorAttr.split(':').map(Number)
        let sels = nodeSel
        if (e.shiftKey) {
          sels = nodeSel.some((s) => s.si === si && s.ai === ai)
            ? nodeSel.filter((s) => !(s.si === si && s.ai === ai))
            : [...nodeSel, { si, ai }]
        } else if (!nodeSel.some((s) => s.si === si && s.ai === ai)) {
          sels = [{ si, ai }]
        }
        setNodeSel(sels)
        dragRef.current = {
          mode: 'anchor', start: pt, sels,
          origShape: structuredClone(nodeShape), moved: false,
        }
        return
      }
      if (hctlAttr && nodeShape) {
        const [si, ai, which] = hctlAttr.split(':')
        dragRef.current = {
          mode: 'hctl', si: +si, ai: +ai, which,
          origShape: structuredClone(nodeShape),
        }
        return
      }
      if (target.getAttribute?.('data-nodepath') != null) return
      if (hitId && hitId !== nodeShape?.id) {
        const shape = doc.shapes.find((s) => s.id === hitId)
        if (shape && !shape.locked) {
          setSelIds([hitId])
          setNodeSel([])
          if (shape.type !== 'path') {
            onStatus?.(t('노드 편집은 패스만 가능합니다 — 우측 패널의 "패스로 변환"을 사용하세요'))
          }
        }
        return
      }
      // 빈 곳(또는 편집 중인 패스 위) 드래그 = 앵커 범위 선택
      dragRef.current = {
        mode: 'node-marquee', start: pt, shift: e.shiftKey,
        base: e.shiftKey ? nodeSel : [],
      }
      setMarquee({ x: pt.x, y: pt.y, w: 0, h: 0 })
      return
    }

    if (tool === 'pen') {
      const draft = penDraftRef.current
      penRedoRef.current = []
      if (!draft) {
        setPenDraft({ anchors: [mkAnchor(pt.x, pt.y)], mouse: pt })
        dragRef.current = { mode: 'pen' }
        return
      }
      const first = draft.anchors[0]
      if (draft.anchors.length > 1 && dist(pt, first) < 8 / view.scale) {
        finalizePen(true)
        return
      }
      setPenDraft({ ...draft, anchors: [...draft.anchors, mkAnchor(pt.x, pt.y)] })
      dragRef.current = { mode: 'pen' }
      return
    }

    if (tool === 'pencil') {
      dragRef.current = { mode: 'pencil', points: [pt] }
      setPencilPts([pt])
      return
    }

    if (tool === 'rect' || tool === 'ellipse' || tool === 'line') {
      const shape = createShape(
        tool === 'line' ? 'line' : tool,
        tool === 'rect' ? { x: pt.x, y: pt.y, w: 0, h: 0 }
          : tool === 'ellipse' ? { cx: pt.x, cy: pt.y, rx: 0, ry: 0 }
          : { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y }
      )
      dragRef.current = { mode: 'create', start: pt, shape }
      setCreateDraft(shape)
      return
    }

    if (tool === 'text') {
      const shape = createShape('text', { x: pt.x, y: pt.y })
      onChange({ ...doc, shapes: [...doc.shapes, shape] }, { commit: true, opKey: 'add-text' })
      setSelIds([shape.id])
      setTool('select')
    }
  }

  // ---- 포인터 이동 ----
  function onPointerMove(e) {
    const drag = dragRef.current
    const pt = worldPt(e)

    if (tool === 'pen' && penDraftRef.current) {
      const draft = penDraftRef.current
      if (drag?.mode === 'pen') {
        // 드래그로 마지막 앵커의 핸들 설정 (미러)
        const anchors = draft.anchors.map((a, i) => {
          if (i !== draft.anchors.length - 1) return a
          return {
            ...a,
            out: { x: pt.x, y: pt.y },
            in: { x: 2 * a.x - pt.x, y: 2 * a.y - pt.y },
          }
        })
        setPenDraft({ ...draft, anchors, mouse: pt })
      } else {
        setPenDraft({ ...draft, mouse: pt })
      }
      if (!drag) return
    }

    if (!drag) return

    switch (drag.mode) {
      case 'pan': {
        setView((v) => ({ ...v, x: drag.ox + e.clientX - drag.sx, y: drag.oy + e.clientY - drag.sy }))
        break
      }
      case 'move': {
        const dx = pt.x - drag.start.x
        const dy = pt.y - drag.start.y
        if (Math.hypot(dx, dy) > 0.5) drag.moved = true
        const moved = drag.origShapes.map((s) => translateShape(s, dx, dy))
        drag.lastDoc = replaceShapes(docRef.current, moved, { commit: false })
        break
      }
      case 'scale': {
        const { b, handle } = drag
        const ax = handle.includes('e') ? b.x : handle.includes('w') ? b.x + b.w : b.x + b.w / 2
        const ay = handle.includes('s') ? b.y : handle.includes('n') ? b.y + b.h : b.y + b.h / 2
        let sx = 1
        let sy = 1
        if (handle.includes('e') || handle.includes('w')) {
          const den = (handle.includes('e') ? b.x + b.w : b.x) - ax
          if (Math.abs(den) > 1e-6) sx = (pt.x - ax) / den
        }
        if (handle.includes('n') || handle.includes('s')) {
          const den = (handle.includes('s') ? b.y + b.h : b.y) - ay
          if (Math.abs(den) > 1e-6) sy = (pt.y - ay) / den
        }
        if (e.shiftKey && handle.length === 2) {
          const v = Math.abs(sx) > Math.abs(sy) ? sx : sy
          sx = v
          sy = v
        }
        sx = Math.max(sx, 0.01)
        sy = Math.max(sy, 0.01)
        const scaled = drag.origShapes.map((s) => scaleShapeFrom(s, sx, sy, ax, ay))
        drag.lastDoc = replaceShapes(docRef.current, scaled, { commit: false })
        drag.moved = true
        break
      }
      case 'rotate': {
        const a1 = Math.atan2(pt.y - drag.c.y, pt.x - drag.c.x)
        let deg = ((a1 - drag.a0) * 180) / Math.PI
        if (e.shiftKey) deg = Math.round(deg / 15) * 15
        const rotated = drag.origShapes.map((s) => rotateShapeFrom(s, deg, drag.c.x, drag.c.y))
        drag.lastDoc = replaceShapes(docRef.current, rotated, { commit: false })
        drag.moved = true
        break
      }
      case 'marquee':
      case 'node-marquee': {
        const x = Math.min(drag.start.x, pt.x)
        const y = Math.min(drag.start.y, pt.y)
        setMarquee({ x, y, w: Math.abs(pt.x - drag.start.x), h: Math.abs(pt.y - drag.start.y) })
        break
      }
      case 'pencil': {
        const last = drag.points[drag.points.length - 1]
        if (dist(pt, last) > 1 / viewRef.current.scale) {
          drag.points.push(pt)
          setPencilPts([...drag.points])
        }
        break
      }
      case 'anchor': {
        const dx = pt.x - drag.start.x
        const dy = pt.y - drag.start.y
        if (Math.hypot(dx, dy) > 0.3) drag.moved = true
        const selSet = new Set(drag.sels.map((s) => s.si + ':' + s.ai))
        const subpaths = drag.origShape.subpaths.map((sp, si) => ({
          ...sp,
          anchors: sp.anchors.map((a, ai) => {
            if (!selSet.has(si + ':' + ai)) return a
            return {
              x: a.x + dx, y: a.y + dy,
              in: { x: a.in.x + dx, y: a.in.y + dy },
              out: { x: a.out.x + dx, y: a.out.y + dy },
            }
          }),
        }))
        drag.lastDoc = replaceShapes(
          docRef.current, [{ ...drag.origShape, subpaths }], { commit: false }
        )
        break
      }
      case 'hctl': {
        const { si, ai, which } = drag
        const orig = drag.origShape.subpaths[si].anchors[ai]
        const other = which === 'out' ? 'in' : 'out'
        // 원래 스무스(양쪽 핸들이 반대 방향)였는지 판단
        const vIn = { x: orig.in.x - orig.x, y: orig.in.y - orig.y }
        const vOut = { x: orig.out.x - orig.x, y: orig.out.y - orig.y }
        const lenIn = Math.hypot(vIn.x, vIn.y)
        const lenOut = Math.hypot(vOut.x, vOut.y)
        const wasSmooth =
          lenIn > 0.01 && lenOut > 0.01 &&
          Math.abs(vIn.x * vOut.y - vIn.y * vOut.x) / (lenIn * lenOut) < 0.15 &&
          vIn.x * vOut.x + vIn.y * vOut.y < 0
        const subpaths = structuredClone(drag.origShape.subpaths)
        const a = subpaths[si].anchors[ai]
        a[which] = { x: pt.x, y: pt.y }
        if (wasSmooth && !e.altKey) {
          const dx = pt.x - a.x
          const dy = pt.y - a.y
          const len = Math.hypot(dx, dy) || 1
          const otherLen = which === 'out' ? lenIn : lenOut
          a[other] = { x: a.x - (dx / len) * otherLen, y: a.y - (dy / len) * otherLen }
        }
        drag.lastDoc = replaceShapes(
          docRef.current, [{ ...drag.origShape, subpaths }], { commit: false }
        )
        drag.moved = true
        break
      }
      case 'create': {
        const { start, shape } = drag
        const next = { ...shape }
        if (shape.type === 'rect') {
          let w = pt.x - start.x
          let h = pt.y - start.y
          if (e.shiftKey) {
            const m = Math.max(Math.abs(w), Math.abs(h))
            w = Math.sign(w || 1) * m
            h = Math.sign(h || 1) * m
          }
          next.x = Math.min(start.x, start.x + w)
          next.y = Math.min(start.y, start.y + h)
          next.w = Math.abs(w)
          next.h = Math.abs(h)
        } else if (shape.type === 'ellipse') {
          let w = pt.x - start.x
          let h = pt.y - start.y
          if (e.shiftKey) {
            const m = Math.max(Math.abs(w), Math.abs(h))
            w = Math.sign(w || 1) * m
            h = Math.sign(h || 1) * m
          }
          next.cx = start.x + w / 2
          next.cy = start.y + h / 2
          next.rx = Math.abs(w) / 2
          next.ry = Math.abs(h) / 2
        } else {
          let x2 = pt.x
          let y2 = pt.y
          if (e.shiftKey) {
            const dx = pt.x - start.x
            const dy = pt.y - start.y
            const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
            const len = Math.hypot(dx, dy)
            x2 = start.x + Math.cos(ang) * len
            y2 = start.y + Math.sin(ang) * len
          }
          next.x2 = x2
          next.y2 = y2
        }
        drag.shape = next
        setCreateDraft(next)
        break
      }
    }
  }

  // ---- 포인터 업 ----
  function onPointerUp() {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag) return

    if (drag.mode === 'marquee') {
      const m = marquee
      setMarquee(null)
      if (!m || (m.w < 3 && m.h < 3)) {
        if (!drag.shift) setSelIds([])
        return
      }
      const ids = docRef.current.shapes
        .filter((s) => s.visible && !s.locked)
        .filter((s) => {
          const b = renderedBounds(s)
          return b.x < m.x + m.w && b.x + b.w > m.x && b.y < m.y + m.h && b.y + b.h > m.y
        })
        .map((s) => s.id)
      const expanded = expandGroupIds(docRef.current.shapes, ids)
      setSelIds(drag.shift ? [...new Set([...selIds, ...expanded])] : expanded)
      return
    }

    if (drag.mode === 'node-marquee') {
      const m = marquee
      setMarquee(null)
      if (!m || (m.w < 3 && m.h < 3)) {
        if (!drag.shift) setNodeSel([])
        return
      }
      if (!nodeShape) return
      const picked = []
      nodeShape.subpaths.forEach((sp, si) => {
        sp.anchors.forEach((a, ai) => {
          if (a.x >= m.x && a.x <= m.x + m.w && a.y >= m.y && a.y <= m.y + m.h) {
            picked.push({ si, ai })
          }
        })
      })
      if (!drag.shift) {
        setNodeSel(picked)
        return
      }
      // Shift=토글: 범위 안의 미선택 앵커는 추가, 이미 선택된 앵커는 해제
      const pickedKeys = new Set(picked.map((n) => n.si + ':' + n.ai))
      const baseKeys = new Set(drag.base.map((n) => n.si + ':' + n.ai))
      setNodeSel([
        ...drag.base.filter((n) => !pickedKeys.has(n.si + ':' + n.ai)),
        ...picked.filter((n) => !baseKeys.has(n.si + ':' + n.ai)),
      ])
      return
    }

    if (drag.mode === 'pencil') {
      setPencilPts(null)
      const pts = drag.points
      if (pts.length >= 3) {
        const k = viewRef.current.scale
        const closeR = 12 / k
        const closed = dist(pts[0], pts[pts.length - 1]) < closeR
        // 꼬리·갈고리를 다듬어 이음새를 깔끔하게 닫는다
        const body = closed ? trimStrokeSeam(pts, closeR) : pts
        const pre = simplifyPoints(body, 1.2 / k) // 손떨림 지터 제거
        if (pre.length >= 2) {
          // 큐빅 곡선 적합으로 앵커 수를 최소화 (코너는 자동 유지)
          const poly = { anchors: pre.map((p) => mkAnchor(p.x, p.y)), closed }
          const [sub] = simplifySubpaths([poly], null, 2 / k)
          const shape = createShape('path', { subpaths: [sub] })
          onChange(
            { ...docRef.current, shapes: [...docRef.current.shapes, shape] },
            { commit: true, opKey: 'pencil' }
          )
          setSelIds([shape.id])
        }
      }
      return
    }

    if (drag.mode === 'create') {
      setCreateDraft(null)
      const s = drag.shape
      const big =
        (s.type === 'rect' && (s.w > 2 || s.h > 2)) ||
        (s.type === 'ellipse' && (s.rx > 1 || s.ry > 1)) ||
        (s.type === 'line' && Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 2)
      if (big) {
        onChange(
          { ...docRef.current, shapes: [...docRef.current.shapes, s] },
          { commit: true, opKey: 'create' }
        )
        setSelIds([s.id])
        setTool('select')
      }
      return
    }

    if (drag.lastDoc && drag.moved !== false && drag.mode !== 'pan' && drag.mode !== 'pen') {
      if (drag.moved) onChange(drag.lastDoc, { commit: true, opKey: drag.mode })
    }
  }

  // ---- 더블클릭 ----
  function onDoubleClick(e) {
    const pt = worldPt(e)
    const target = e.target
    if (tool === 'select') {
      const hitId = target.closest?.('[data-id]')?.getAttribute('data-id')
      const shape = doc.shapes.find((s) => s.id === hitId)
      if (shape?.type === 'path' && !shape.locked) {
        setSelIds([hitId])
        setNodeSel([])
        setTool('node')
      }
      return
    }
    if (tool === 'node' && nodeShape) {
      const anchorAttr = target.getAttribute?.('data-anchor')
      if (anchorAttr) {
        const [si, ai] = anchorAttr.split(':').map(Number)
        const subpaths = toggleAnchorType(nodeShape.subpaths, si, ai)
        replaceShapes(doc, [{ ...nodeShape, subpaths }], { commit: true, opKey: 'toggle-anchor' })
        return
      }
      if (target.getAttribute?.('data-nodepath') != null) {
        const hit = nearestOnSubpaths(nodeShape.subpaths, pt)
        if (hit && hit.d < 12 / view.scale) {
          const res = insertAnchorAt(nodeShape.subpaths, hit.si, hit.ai, hit.t)
          replaceShapes(doc, [{ ...nodeShape, subpaths: res.subpaths }], {
            commit: true, opKey: 'insert-anchor',
          })
          setNodeSel([{ si: hit.si, ai: res.index }])
        }
      }
    }
  }

  const cursor = spaceHeld
    ? 'grab'
    : tool === 'select' || tool === 'node'
      ? 'default'
      : 'crosshair'

  return (
    <div className="canvas-wrap" ref={wrapRef} style={{ cursor }}>
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={onDoubleClick}
      >
        <GradientDefs shapes={doc.shapes} />
        <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
          <rect x={-4 / view.scale} y={-4 / view.scale}
            width={doc.width + 8 / view.scale} height={doc.height + 8 / view.scale}
            fill="rgba(0,0,0,0.35)" rx={4 / view.scale} pointerEvents="none" />
          <rect x={0} y={0} width={doc.width} height={doc.height} fill="#ffffff" />
          {doc.shapes.filter((s) => s.visible).map((s) => (
            <ShapeNode key={s.id} s={s} />
          ))}
          {createDraft && <ShapeNode s={{ ...createDraft, id: '__draft' }} />}
          {pencilPts && pencilPts.length > 1 && (
            <>
              <polyline
                points={pencilPts.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none" stroke="#4f8cff" strokeWidth={1.5 / view.scale}
                pointerEvents="none" />
              {pencilPts.length > 8 &&
                dist(pencilPts[pencilPts.length - 1], pencilPts[0]) < 12 / view.scale && (
                <circle cx={pencilPts[0].x} cy={pencilPts[0].y} r={7 / view.scale}
                  fill="none" stroke="#22c55e" strokeWidth={1.5 / view.scale}
                  pointerEvents="none" />
              )}
            </>
          )}
          {tool === 'select' && selBounds && selectedShapes.length > 0 && (
            <SelectionOverlay bounds={selBounds} k={view.scale} />
          )}
          {nodeShape && <NodeOverlay shape={nodeShape} nodeSel={nodeSel} k={view.scale} />}
          {penDraft && <PenPreview draft={penDraft} k={view.scale} />}
          {marquee && (
            <rect x={marquee.x} y={marquee.y} width={marquee.w} height={marquee.h}
              fill="rgba(79,140,255,0.1)" stroke="#4f8cff" strokeWidth={1 / view.scale}
              pointerEvents="none" />
          )}
        </g>
      </svg>
    </div>
  )
}
