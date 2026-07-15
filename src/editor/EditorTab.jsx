import { useCallback, useEffect, useRef, useState } from 'react'
import CanvasView from './CanvasView'
import PropertiesPanel from './PropertiesPanel'
import LayersPanel from './LayersPanel'
import { exportSvg, importSvgString } from './svgio'
import { applyBoolean } from './booleanOps'
import {
  createShape, cloneShape, translateShape, scaleShapeFrom, renderedBounds,
  unionBounds, shapeToPathShape, expandGroupIds, newId,
} from './model'
import { deleteAnchors, simplifySubpaths, countAnchors } from './pathUtils'
import { svgToRaster, downloadBlob, isSvgFile } from '../lib/convert'
import { useT, tr } from '../i18n'

const MAIN_TOOLS = [
  { id: 'select', key: 'V', label: '선택', icon: '◮' },
  { id: 'node', key: 'A', label: '노드(앵커) 편집', icon: '△' },
  { id: 'node-add', key: '+', label: '앵커 추가 — 패스 위 클릭', icon: '⊕' },
  { id: 'node-del', key: '-', label: '앵커 삭제 — 앵커 클릭', icon: '⊖' },
  { id: 'pen', key: 'P', label: '펜', icon: '✒' },
  { id: 'pencil', key: 'N', label: '연필(자유곡선)', icon: '✏' },
]
const NODE_TOOLS = ['node', 'node-add', 'node-del']
const SHAPE_TOOLS = [
  { id: 'rect', key: 'R', label: '사각형', icon: '▭' },
  { id: 'ellipse', key: 'E', label: '원', icon: '◯' },
  { id: 'line', key: 'L', label: '선', icon: '╱' },
]
const TEXT_TOOL = { id: 'text', key: 'T', label: '텍스트', icon: 'T' }
const ALL_TOOLS = [...MAIN_TOOLS, ...SHAPE_TOOLS, TEXT_TOOL]
const TOOL_KEYS = Object.fromEntries(ALL_TOOLS.map((t) => [t.key.toLowerCase(), t.id]))
TOOL_KEYS['='] = 'node-add' // '+'는 Shift+= 이므로 =도 허용
const SHAPE_IDS = SHAPE_TOOLS.map((t) => t.id)

const INITIAL_DOC = { width: 1000, height: 700, shapes: [] }
const DEFAULT_DOC_NAME = '무제'

// 파일 저장 대화상자 지원 여부 (Chrome/Edge 계열, https·localhost 에서만)
const CAN_PICK_FILE = typeof window !== 'undefined' && 'showSaveFilePicker' in window
const stripExt = (n) => n.replace(/\.[^.]+$/, '')

export default function EditorTab({ active = true }) {
  const { t } = useT()
  const [doc, setDoc] = useState(INITIAL_DOC)
  const [selIds, setSelIds] = useState([])
  const [tool, setTool] = useState('select')
  const [nodeSel, setNodeSel] = useState([])
  const [view, setView] = useState({ x: 40, y: 40, scale: 0.8 })
  const [status, setStatus] = useState('')
  const [codeOpen, setCodeOpen] = useState(false)
  const [codeText, setCodeText] = useState('')
  const [lastShape, setLastShape] = useState('rect')
  const [sideOpen, setSideOpen] = useState(true)
  const [fileMenuOpen, setFileMenuOpen] = useState(false)
  const [fitMargin, setFitMargin] = useState(1)
  const [docName, setDocName] = useState(() => tr(DEFAULT_DOC_NAME))
  const svgHandleRef = useRef(null)
  const pngHandleRef = useRef(null)
  const penApiRef = useRef(null)

  useEffect(() => {
    if (SHAPE_IDS.includes(tool)) setLastShape(tool)
  }, [tool])

  const fileInputRef = useRef(null)
  const sizeRef = useRef({ w: 800, h: 600 })
  const clipboardRef = useRef([])
  const fittedRef = useRef(false)
  const historyRef = useRef({ stack: [INITIAL_DOC], idx: 0, lastOp: null, lastTime: 0 })
  const docRef = useRef(doc)
  docRef.current = doc

  // ---- 히스토리 ----
  const onChange = useCallback((next, { commit = true, opKey } = {}) => {
    setDoc(next)
    if (!commit) return
    const h = historyRef.current
    const now = Date.now()
    // 연속된 같은 종류의 변경(색상 드래그 등)은 마지막 항목을 교체
    if (opKey && h.lastOp === opKey && now - h.lastTime < 800 && h.idx > 0) {
      h.stack[h.idx] = next
    } else {
      h.stack = h.stack.slice(0, h.idx + 1)
      h.stack.push(next)
      if (h.stack.length > 100) h.stack.shift()
      h.idx = h.stack.length - 1
    }
    h.lastOp = opKey || null
    h.lastTime = now
  }, [])

  function restore(idx) {
    const h = historyRef.current
    h.idx = idx
    h.lastOp = null
    const d = h.stack[idx]
    setDoc(d)
    setNodeSel([])
    setSelIds((ids) => ids.filter((id) => d.shapes.some((s) => s.id === id)))
  }
  const undo = () => historyRef.current.idx > 0 && restore(historyRef.current.idx - 1)
  const redo = () =>
    historyRef.current.idx < historyRef.current.stack.length - 1 &&
    restore(historyRef.current.idx + 1)

  // 펜 툴로 점을 찍는 중이면 문서 히스토리 대신 펜 포인트를 되돌린다
  const doUndo = () => {
    if (penApiRef.current?.active && penApiRef.current.undo()) return
    undo()
  }
  const doRedo = () => {
    if (penApiRef.current?.active && penApiRef.current.redo()) return
    redo()
  }

  const selectedShapes = doc.shapes.filter((s) => selIds.includes(s.id))
  const shapeTool = SHAPE_TOOLS.find((x) => x.id === lastShape)

  // ---- 공용 편집 헬퍼 ----
  function updateShapes(ids, patchFn, opKey) {
    const next = {
      ...docRef.current,
      shapes: docRef.current.shapes.map((s) => (ids.includes(s.id) ? patchFn(s) : s)),
    }
    onChange(next, { commit: true, opKey })
  }

  const updateStyle = (patch, opKey) =>
    updateShapes(selIds, (s) => ({ ...s, ...structuredClone(patch) }), opKey)

  const setShapeProps = (id, patch, opKey) =>
    updateShapes([id], (s) => ({ ...s, ...patch }), opKey)

  function setBoundsProp(prop, value) {
    const s = selectedShapes[0]
    if (!s) return
    const b = renderedBounds(s)
    let next
    if (prop === 'x') next = translateShape(s, value - b.x, 0)
    else if (prop === 'y') next = translateShape(s, 0, value - b.y)
    else if (prop === 'w' && b.w > 0.01 && value > 0)
      next = scaleShapeFrom(s, value / b.w, 1, b.x, b.y)
    else if (prop === 'h' && b.h > 0.01 && value > 0)
      next = scaleShapeFrom(s, 1, value / b.h, b.x, b.y)
    if (next) updateShapes([s.id], () => next, 'bounds-' + prop)
  }

  // ---- 액션 ----
  function removeSelected() {
    if (NODE_TOOLS.includes(tool) && nodeSel.length && selIds.length === 1) {
      const s = docRef.current.shapes.find((x) => x.id === selIds[0])
      if (s?.type === 'path') {
        const sels = new Set(nodeSel.map((n) => n.si + ':' + n.ai))
        const subpaths = deleteAnchors(s.subpaths, sels)
        setNodeSel([])
        if (!subpaths.length) {
          onChange(
            { ...docRef.current, shapes: docRef.current.shapes.filter((x) => x.id !== s.id) },
            { opKey: 'delete' }
          )
          setSelIds([])
        } else {
          updateShapes([s.id], (x) => ({ ...x, subpaths }), 'delete-anchor')
        }
        return
      }
    }
    if (!selIds.length) return
    onChange(
      { ...docRef.current, shapes: docRef.current.shapes.filter((s) => !selIds.includes(s.id)) },
      { opKey: 'delete' }
    )
    setSelIds([])
    setNodeSel([])
  }

  function duplicateSelected() {
    if (!selectedShapes.length) return
    const gidMap = new Map()
    const clones = selectedShapes.map((s) => {
      const c = cloneShape(translateShape(s, 16, 16))
      if (c.groupId) {
        if (!gidMap.has(c.groupId)) gidMap.set(c.groupId, 'g' + newId())
        c.groupId = gidMap.get(c.groupId)
      }
      return c
    })
    onChange(
      { ...docRef.current, shapes: [...docRef.current.shapes, ...clones] },
      { opKey: 'duplicate' }
    )
    setSelIds(clones.map((c) => c.id))
  }

  function copySelected() {
    if (selectedShapes.length) clipboardRef.current = structuredClone(selectedShapes)
  }

  function pasteClipboard() {
    if (!clipboardRef.current.length) return
    const gidMap = new Map()
    const clones = clipboardRef.current.map((s) => {
      const c = cloneShape(translateShape(s, 16, 16))
      if (c.groupId) {
        if (!gidMap.has(c.groupId)) gidMap.set(c.groupId, 'g' + newId())
        c.groupId = gidMap.get(c.groupId)
      }
      return c
    })
    onChange(
      { ...docRef.current, shapes: [...docRef.current.shapes, ...clones] },
      { opKey: 'paste' }
    )
    setSelIds(clones.map((c) => c.id))
  }

  function groupSelected() {
    if (selIds.length < 2) return
    const gid = 'g' + newId()
    // 멤버를 인접하게 재배치 (첫 멤버 위치에)
    const shapes = docRef.current.shapes
    const members = shapes.filter((s) => selIds.includes(s.id)).map((s) => ({ ...s, groupId: gid }))
    const rest = shapes.filter((s) => !selIds.includes(s.id))
    const firstIdx = shapes.findIndex((s) => selIds.includes(s.id))
    const before = rest.slice(0, Math.min(firstIdx, rest.length))
    const after = rest.slice(Math.min(firstIdx, rest.length))
    onChange({ ...docRef.current, shapes: [...before, ...members, ...after] }, { opKey: 'group' })
    setStatus(t('그룹 생성 ({n}개)', { n: members.length }))
  }

  function ungroupSelected() {
    updateShapes(selIds, (s) => {
      const c = { ...s }
      delete c.groupId
      return c
    }, 'ungroup')
    setStatus(t('그룹 해제'))
  }

  function convertToPath() {
    updateShapes(selIds, (s) => {
      if (!['rect', 'ellipse', 'line'].includes(s.type)) return s
      return shapeToPathShape(s) || s
    }, 'to-path')
    setStatus(t('패스로 변환 완료 — 노드(A) 툴로 편집하세요'))
  }

  function simplifySelected(tolerance) {
    const d = docRef.current
    // 노드 툴에서 앵커 3개 이상 선택 시 그 구간만, 아니면 선택된 패스 전체
    const nodeScope = NODE_TOOLS.includes(tool) && selIds.length === 1 && nodeSel.length >= 3
    const selKeys = nodeScope ? new Set(nodeSel.map((n) => n.si + ':' + n.ai)) : null
    let before = 0
    let after = 0
    const shapes = d.shapes.map((s) => {
      if (!selIds.includes(s.id) || s.type !== 'path') return s
      before += countAnchors(s.subpaths)
      const subpaths = simplifySubpaths(s.subpaths, selKeys, tolerance)
      after += countAnchors(subpaths)
      return { ...s, subpaths }
    })
    if (!before) return
    onChange({ ...d, shapes })
    setNodeSel([])
    if (after < before) {
      setStatus(t('단순화: 앵커 {before}개 → {after}개 (허용 오차 {tol}px)', { before, after, tol: tolerance }))
    } else {
      setStatus(t('단순화: 줄일 앵커가 없습니다 ({n}개) — 허용 오차를 키워보세요', { n: before }))
    }
  }

  function runBoolean(op) {
    const shapes = docRef.current.shapes
    const targets = shapes.filter(
      (s) => selIds.includes(s.id) && s.type !== 'text' && s.type !== 'image'
    )
    if (targets.length < 2) return
    const result = applyBoolean(targets, op)
    if (!result) {
      setStatus(t('패스파인더 연산 실패'))
      return
    }
    const targetIds = new Set(targets.map((s) => s.id))
    const firstIdx = shapes.findIndex((s) => targetIds.has(s.id))
    const nextShapes = shapes.filter((s) => !targetIds.has(s.id))
    nextShapes.splice(firstIdx, 0, result)
    onChange({ ...docRef.current, shapes: nextShapes }, { opKey: 'boolean' })
    setSelIds([result.id])
    setNodeSel([])
  }

  // ---- 레이어 패널 액션 ----
  function addLayer() {
    const d = docRef.current
    const shape = createShape('rect', {
      x: d.width / 2 - 60, y: d.height / 2 - 45, w: 120, h: 90,
    })
    const shapes = [...d.shapes]
    // 선택된 레이어 바로 위, 선택이 없으면 맨 위
    const selIdxs = shapes
      .map((s, i) => (selIds.includes(s.id) ? i : -1))
      .filter((i) => i >= 0)
    const at = selIdxs.length ? Math.max(...selIdxs) + 1 : shapes.length
    shapes.splice(at, 0, shape)
    onChange({ ...d, shapes }, { opKey: 'add-layer' })
    setSelIds([shape.id])
    setStatus(t('새 레이어 추가 — 도형을 그리거나 속성에서 수정하세요'))
  }

  function duplicateLayers() {
    const shapes = docRef.current.shapes
    const sel = shapes.filter((s) => selIds.includes(s.id))
    if (!sel.length) return
    const gidMap = new Map()
    const clones = sel.map((s) => {
      const c = cloneShape(s)
      c.name = t('{name} 복사', { name: s.name })
      if (c.groupId) {
        if (!gidMap.has(c.groupId)) gidMap.set(c.groupId, 'g' + newId())
        c.groupId = gidMap.get(c.groupId)
      }
      return c
    })
    const next = [...shapes]
    const lastIdx = Math.max(...sel.map((s) => shapes.indexOf(s)))
    next.splice(lastIdx + 1, 0, ...clones)
    onChange({ ...docRef.current, shapes: next }, { opKey: 'layer-dup' })
    setSelIds(clones.map((c) => c.id))
  }

  function selectAll() {
    setSelIds(doc.shapes.filter((s) => !s.locked && s.visible).map((s) => s.id))
  }

  function reorderShape(id, dir) {
    const shapes = [...docRef.current.shapes]
    const i = shapes.findIndex((s) => s.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= shapes.length) return
    ;[shapes[i], shapes[j]] = [shapes[j], shapes[i]]
    onChange({ ...docRef.current, shapes }, { opKey: 'reorder' })
  }

  // ---- 파일 입출력 ----
  function newDocument() {
    if (
      docRef.current.shapes.length &&
      !window.confirm(t('새 문서를 만들까요? 현재 작업 내용이 지워집니다. (Ctrl+Z로 되돌릴 수 있어요)'))
    )
      return
    onChange(
      { width: docRef.current.width, height: docRef.current.height, shapes: [] },
      { opKey: 'new-doc' }
    )
    setSelIds([])
    setNodeSel([])
    setTool('select')
    setDocName(tr(DEFAULT_DOC_NAME))
    svgHandleRef.current = null
    pngHandleRef.current = null
    setStatus(t('새 문서를 시작했습니다'))
  }

  async function handleOpenFile(file) {
    if (!file) return
    try {
      if (isSvgFile(file)) {
        const imported = importSvgString(await file.text())
        if (!docRef.current.shapes.length) {
          const next = { ...imported }
          onChange(next, { opKey: 'import' })
          fittedRef.current = false
          fitView(next)
          // 빈 문서에 불러온 경우 그 파일이 곧 현재 문서가 된다
          setDocName(stripExt(file.name))
          svgHandleRef.current = null
          pngHandleRef.current = null
        } else {
          onChange(
            { ...docRef.current, shapes: [...docRef.current.shapes, ...imported.shapes] },
            { opKey: 'import' }
          )
        }
        setSelIds(imported.shapes.map((s) => s.id))
        setStatus(t('SVG 불러오기: 도형 {n}개', { n: imported.shapes.length }))
      } else {
        const dataUrl = await new Promise((res, rej) => {
          const r = new FileReader()
          r.onload = () => res(r.result)
          r.onerror = rej
          r.readAsDataURL(file)
        })
        const img = await new Promise((res, rej) => {
          const im = new Image()
          im.onload = () => res(im)
          im.onerror = rej
          im.src = dataUrl
        })
        const k = Math.min(1, (docRef.current.width * 0.8) / img.naturalWidth,
          (docRef.current.height * 0.8) / img.naturalHeight)
        const shape = createShape('image', {
          x: 20, y: 20, w: img.naturalWidth * k, h: img.naturalHeight * k,
        }, { href: dataUrl })
        onChange(
          { ...docRef.current, shapes: [...docRef.current.shapes, shape] },
          { opKey: 'import' }
        )
        setSelIds([shape.id])
      }
    } catch (e) {
      setStatus(t('불러오기 실패: {msg}', { msg: e.message }))
    }
  }

  // 브라우저가 파일 저장 대화상자를 지원하면 폴더·이름을 직접 고르게 하고,
  // 아니면 이름을 물어본 뒤 다운로드로 저장한다.
  async function saveFile(blob, ext, { saveAs, handleRef, description, mime, rename }) {
    if (CAN_PICK_FILE) {
      try {
        let handle = saveAs ? null : handleRef.current
        if (!handle) {
          handle = await window.showSaveFilePicker({
            suggestedName: `${docName}.${ext}`,
            types: [{ description, accept: { [mime]: ['.' + ext] } }],
          })
        }
        const w = await handle.createWritable()
        await w.write(blob)
        await w.close()
        handleRef.current = handle
        if (rename) setDocName(stripExt(handle.name))
        setStatus(t('저장 완료: {name}', { name: handle.name }))
        return
      } catch (e) {
        if (e.name === 'AbortError') return // 사용자가 취소
        setStatus(t('저장 대화상자를 열 수 없어 다운로드로 저장합니다: {msg}', { msg: e.message }))
      }
    }
    let name = docName
    if (saveAs) {
      const input = window.prompt(t('파일 이름'), docName)
      if (input === null) return
      name = stripExt(input.trim()) || docName
      if (rename) setDocName(name)
    }
    downloadBlob(blob, `${name}.${ext}`)
    setStatus(t('저장 완료: {name}', { name: `${name}.${ext}` }))
  }

  function saveSvg(saveAs = false) {
    const blob = new Blob([exportSvg(docRef.current)], { type: 'image/svg+xml' })
    return saveFile(blob, 'svg', {
      saveAs, handleRef: svgHandleRef, rename: true,
      description: t('SVG 코드'), mime: 'image/svg+xml',
    })
  }

  async function savePng(saveAs = false) {
    try {
      const blob = await svgToRaster(exportSvg(docRef.current), { format: 'png', scale: 2 })
      await saveFile(blob, 'png', {
        saveAs, handleRef: pngHandleRef, rename: false,
        description: 'PNG', mime: 'image/png',
      })
    } catch (e) {
      setStatus(t('PNG 내보내기 실패: {msg}', { msg: e.message }))
    }
  }

  function openCode() {
    setCodeText(exportSvg(doc))
    setCodeOpen(true)
  }

  function applyCode() {
    try {
      const imported = importSvgString(codeText)
      onChange(imported, { opKey: 'code-apply' })
      setSelIds([])
      setNodeSel([])
      setCodeOpen(false)
      fittedRef.current = false
      fitView(imported)
    } catch (e) {
      setStatus(e.message)
    }
  }

  // ---- 뷰 ----
  function fitView(d = docRef.current) {
    const { w, h } = sizeRef.current
    const k = Math.min((w - 100) / d.width, (h - 100) / d.height, 2)
    const scale = Math.max(0.05, k)
    setView({
      x: (w - d.width * scale) / 2,
      y: (h - d.height * scale) / 2,
      scale,
    })
  }

  const onSize = useCallback((size) => {
    sizeRef.current = size
    if (!fittedRef.current && size.w > 0) {
      fittedRef.current = true
      fitView()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- 캔버스/내용 맞춤 ----
  function contentBounds() {
    const shapes = docRef.current.shapes
    if (!shapes.length) return null
    return unionBounds(shapes.map(renderedBounds))
  }

  // 캔버스 크기를 내용 경계 + 여백에 맞추고, 내용을 여백 위치로 이동
  function fitCanvasToContent() {
    const b = contentBounds()
    if (!b) {
      setStatus(t('맞출 내용이 없습니다'))
      return
    }
    const m = fitMargin
    const d = docRef.current
    const next = {
      width: Math.max(1, Math.round(b.w + m * 2)),
      height: Math.max(1, Math.round(b.h + m * 2)),
      shapes: d.shapes.map((s) => translateShape(s, m - b.x, m - b.y)),
    }
    onChange(next)
    fitView(next)
    setStatus(t('캔버스를 내용에 맞춤: {w}×{h} (여백 {m}px)', { w: next.width, h: next.height, m }))
  }

  // 내용을 비율 유지하며 캔버스 안(여백 제외)에 꽉 차게 확대/축소 + 가운데 정렬
  function fitContentToCanvas() {
    const b = contentBounds()
    if (!b || b.w < 0.01 || b.h < 0.01) {
      setStatus(t('맞출 내용이 없습니다'))
      return
    }
    const d = docRef.current
    const m = Math.min(fitMargin, (d.width - 1) / 2, (d.height - 1) / 2)
    const k = Math.min((d.width - m * 2) / b.w, (d.height - m * 2) / b.h)
    const dx = (d.width - b.w * k) / 2 - b.x * k
    const dy = (d.height - b.h * k) / 2 - b.y * k
    const shapes = d.shapes.map((s) =>
      translateShape(scaleShapeFrom(s, k, k, 0, 0), dx, dy)
    )
    onChange({ ...d, shapes })
    setStatus(t('내용을 캔버스에 맞춤: ×{k} (여백 {m}px)', { k: k.toFixed(2), m }))
  }

  function zoomBy(factor) {
    const { w, h } = sizeRef.current
    setView((v) => {
      const k = Math.min(32, Math.max(0.05, v.scale * factor))
      const wx = (w / 2 - v.x) / v.scale
      const wy = (h / 2 - v.y) / v.scale
      return { x: w / 2 - wx * k, y: h / 2 - wy * k, scale: k }
    })
  }

  // ---- 키보드 ----
  useEffect(() => {
    function onKey(e) {
      if (!active) return // 다른 탭을 보는 중이면 편집기 단축키를 무시
      const typing =
        /^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable
      // 저장은 입력칸(문서 이름 등)에 있어도 동작해야 브라우저 "페이지 저장"이 뜨지 않는다
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveSvg(e.shiftKey)
        return
      }
      if (typing) return
      const k = e.key.toLowerCase()
      if (e.ctrlKey || e.metaKey) {
        if (k === 'z') {
          e.preventDefault()
          if (e.shiftKey) doRedo()
          else doUndo()
        } else if (k === 'y') {
          e.preventDefault()
          doRedo()
        } else if (k === 'c') {
          e.preventDefault()
          copySelected()
        } else if (k === 'v') {
          e.preventDefault()
          pasteClipboard()
        } else if (k === 'd') {
          e.preventDefault()
          duplicateSelected()
        } else if (k === 'g') {
          e.preventDefault()
          if (e.shiftKey) ungroupSelected()
          else groupSelected()
        } else if (k === 'a') {
          e.preventDefault()
          selectAll()
        }
        return
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        removeSelected()
        return
      }
      if (e.key.startsWith('Arrow')) {
        if (!selIds.length) return
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        updateShapes(selIds, (s) => translateShape(s, dx, dy), 'nudge')
        return
      }
      if (e.key === 'Escape') {
        setSelIds([])
        setNodeSel([])
        return
      }
      if (TOOL_KEYS[k]) setTool(TOOL_KEYS[k])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="editor">
      <div className="editor-topbar">
        <div className="toolbar-group">
          <div className="menu-wrap">
            <button onClick={() => setFileMenuOpen((v) => !v)}>{t('파일 ▾')}</button>
            {fileMenuOpen && (
              <>
                <div className="menu-backdrop" onClick={() => setFileMenuOpen(false)} />
                <div className="menu">
                  {[
                    [t('새 문서'), newDocument],
                    [t('불러오기 (SVG/이미지)'), () => fileInputRef.current?.click()],
                    [t('SVG 저장 (Ctrl+S)'), () => saveSvg(false)],
                    [t('다른 이름으로 저장 (Ctrl+Shift+S)'), () => saveSvg(true)],
                    [t('PNG 내보내기'), () => savePng(false)],
                    [t('다른 이름으로 PNG 내보내기'), () => savePng(true)],
                  ].map(([label, fn]) => (
                    <button
                      key={label}
                      onClick={() => {
                        setFileMenuOpen(false)
                        fn()
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef} type="file"
            accept=".svg,image/svg+xml,.png,.jpg,.jpeg,.gif,.bmp,.webp"
            style={{ display: 'none' }}
            onChange={(e) => {
              handleOpenFile(e.target.files[0])
              e.target.value = ''
            }}
          />
          <input
            className="doc-name"
            value={docName}
            title={t('문서 이름 — 저장할 파일 이름입니다')}
            onChange={(e) => {
              setDocName(e.target.value)
              // 이름을 바꾸면 기존 파일과 연결을 끊는다 (다음 저장 때 위치를 다시 묻는다)
              svgHandleRef.current = null
              pngHandleRef.current = null
            }}
            onBlur={(e) => !e.target.value.trim() && setDocName(tr(DEFAULT_DOC_NAME))}
          />
          <button onClick={openCode}>{t('코드')}</button>
        </div>
        <div className="toolbar-group">
          <button onClick={doUndo} title={t('실행 취소 (Ctrl+Z)')}>↩</button>
          <button onClick={doRedo} title={t('다시 실행 (Ctrl+Y)')}>↪</button>
        </div>
        <div className="toolbar-group">
          <label>{t('캔버스')}</label>
          <input
            type="number" min={1} value={doc.width}
            onChange={(e) => onChange({ ...doc, width: Math.max(1, +e.target.value) }, { opKey: 'canvas-size' })}
          />
          ×
          <input
            type="number" min={1} value={doc.height}
            onChange={(e) => onChange({ ...doc, height: Math.max(1, +e.target.value) }, { opKey: 'canvas-size' })}
          />
        </div>
        <div className="toolbar-group">
          <button onClick={() => zoomBy(1 / 1.25)}>−</button>
          <span className="zoom-label">{Math.round(view.scale * 100)}%</span>
          <button onClick={() => zoomBy(1.25)}>+</button>
          <button onClick={() => fitView()}>{t('맞춤')}</button>
        </div>
        <div className="toolbar-group">
          <button onClick={fitCanvasToContent} title={t('캔버스 크기를 내용 경계 + 여백에 맞게 잘라냅니다')}>
            {t('캔버스→내용')}
          </button>
          <button onClick={fitContentToCanvas} title={t('내용을 비율 유지하며 캔버스 안에 여백을 두고 꽉 차게 키우거나 줄입니다')}>
            {t('내용→캔버스')}
          </button>
          <label>{t('여백')}</label>
          <input
            type="number" min={0} value={fitMargin}
            onChange={(e) => setFitMargin(Math.max(0, +e.target.value))}
            title={t('맞춤 시 남길 여백 (px)')}
          />
        </div>
      </div>

      <div className="editor-body">
        <div className="editor-tools">
          {MAIN_TOOLS.map((tl) => (
            <button
              key={tl.id}
              className={'tool-btn' + (tool === tl.id ? ' active' : '')}
              title={t('{label} ({key})', { label: t(tl.label), key: tl.key })}
              onClick={() => setTool(tl.id)}
            >
              {tl.icon}
            </button>
          ))}
          <div className="tool-flyout-wrap">
            <button
              className={'tool-btn' + (SHAPE_IDS.includes(tool) ? ' active' : '')}
              title={t('도형: {label} ({key}) — 다른 도형은 마우스 올려 선택', {
                label: t(shapeTool?.label || ''),
                key: shapeTool?.key || '',
              })}
              onClick={() => setTool(lastShape)}
            >
              {shapeTool?.icon}
              <span className="flyout-corner" />
            </button>
            <div className="tool-flyout">
              {SHAPE_TOOLS.map((tl) => (
                <button
                  key={tl.id}
                  className={'tool-btn' + (tool === tl.id ? ' active' : '')}
                  title={t('{label} ({key})', { label: t(tl.label), key: tl.key })}
                  onClick={() => setTool(tl.id)}
                >
                  {tl.icon}
                  <span className="flyout-label">{t(tl.label)}</span>
                </button>
              ))}
            </div>
          </div>
          <button
            className={'tool-btn' + (tool === TEXT_TOOL.id ? ' active' : '')}
            title={t('{label} ({key})', { label: t(TEXT_TOOL.label), key: TEXT_TOOL.key })}
            onClick={() => setTool(TEXT_TOOL.id)}
          >
            {TEXT_TOOL.icon}
          </button>
        </div>

        <CanvasView
          active={active}
          doc={doc} onChange={onChange}
          selIds={selIds} setSelIds={setSelIds}
          tool={tool} setTool={setTool}
          nodeSel={nodeSel} setNodeSel={setNodeSel}
          view={view} setView={setView}
          onSize={onSize} onStatus={setStatus}
          penApiRef={penApiRef}
        />

        <button
          className="side-toggle"
          title={sideOpen ? t('패널 접기') : t('패널 펼치기')}
          onClick={() => setSideOpen((v) => !v)}
        >
          {sideOpen ? '▶' : '◀'}
        </button>

        <div className="editor-side" style={sideOpen ? undefined : { display: 'none' }}>
          <PropertiesPanel
            shapes={selectedShapes}
            updateStyle={updateStyle}
            setShapeProps={setShapeProps}
            setBoundsProp={setBoundsProp}
            nodeSelCount={NODE_TOOLS.includes(tool) ? nodeSel.length : 0}
            actions={{
              boolean: runBoolean,
              group: groupSelected,
              ungroup: ungroupSelected,
              toPath: convertToPath,
              duplicate: duplicateSelected,
              remove: removeSelected,
              simplify: simplifySelected,
              selectAll,
            }}
          />
          <LayersPanel
            shapes={doc.shapes}
            selIds={selIds}
            setSelIds={(ids) => {
              setSelIds(expandGroupIds(doc.shapes, ids))
              setNodeSel([])
            }}
            updateShape={setShapeProps}
            reorder={reorderShape}
            onAdd={addLayer}
            onDuplicate={duplicateLayers}
            onRemove={removeSelected}
          />
        </div>
      </div>

      <div className="editor-status">{status}</div>

      {codeOpen && (
        <div className="modal-backdrop" onClick={() => setCodeOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-title">{t('SVG 코드')}</div>
            <textarea
              value={codeText}
              onChange={(e) => setCodeText(e.target.value)}
              spellCheck={false}
            />
            <div className="prop-actions">
              <button onClick={() => navigator.clipboard.writeText(codeText).then(() => setStatus(t('코드 복사됨')))}>
                {t('복사')}
              </button>
              <button onClick={applyCode}>{t('적용 (문서 교체)')}</button>
              <button onClick={() => setCodeOpen(false)}>{t('닫기')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
