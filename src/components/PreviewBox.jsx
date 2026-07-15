import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'

const MIN = 0.05
const MAX = 32
const clamp = (v) => Math.min(MAX, Math.max(MIN, v))

// 확대/축소·팬이 되는 미리보기 상자.
// zoom=null 이면 상자에 맞춤 — 작은 결과(예: 64×64)도 상자를 채우도록 확대한다.
export default function PreviewBox({ label, src, alt, pixelated, children }) {
  const { t } = useT()
  const [nat, setNat] = useState(null) // 이미지 원래 크기
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(null)
  const viewRef = useRef(null)
  const dragRef = useRef(null)
  const zoomRef = useRef(null)

  // 새 이미지가 오면 맞춤으로 되돌린다
  useEffect(() => {
    setZoom(null)
    setNat(null)
  }, [src])

  useEffect(() => {
    const el = viewRef.current
    if (!el) return
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()
    return () => ro.disconnect()
  }, [src])

  const fit = nat && box.w ? clamp(Math.min(box.w / nat.w, box.h / nat.h)) : 1
  const scale = zoom ?? fit
  zoomRef.current = scale
  const scrollable = nat ? nat.w * scale > box.w + 1 || nat.h * scale > box.h + 1 : false
  // 크게 확대하면 보간으로 뭉개지지 않게 픽셀을 그대로 보여준다
  const crisp = pixelated || scale >= 4

  // 휠로 확대/축소
  useEffect(() => {
    const el = viewRef.current
    if (!el || !src) return
    const onWheel = (e) => {
      e.preventDefault()
      setZoom(clamp(zoomRef.current * Math.exp(-e.deltaY * 0.0015)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [src])

  function onPointerDown(e) {
    if (!scrollable) return
    const el = viewRef.current
    dragRef.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop }
    el.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e) {
    const d = dragRef.current
    if (!d) return
    const el = viewRef.current
    el.scrollLeft = d.sl - (e.clientX - d.x)
    el.scrollTop = d.st - (e.clientY - d.y)
  }

  const endDrag = () => {
    dragRef.current = null
  }

  return (
    <div className="preview-box">
      <div className="preview-label">{label}</div>
      {src ? (
        <>
          <div className="preview-zoom">
            <button className="mini" onClick={() => setZoom(clamp(scale / 1.5))} title={t('축소')}>−</button>
            <span className="unit">{Math.round(scale * 100)}%</span>
            <button className="mini" onClick={() => setZoom(clamp(scale * 1.5))} title={t('확대')}>+</button>
            <button
              className={'mini' + (zoom === null ? ' active' : '')}
              onClick={() => setZoom(null)}
              title={t('상자에 맞추기')}
            >
              {t('맞춤')}
            </button>
            <button
              className={'mini' + (zoom === 1 ? ' active' : '')}
              onClick={() => setZoom(1)}
              title={t('원본 크기 (100%)')}
            >
              1:1
            </button>
            {nat && <span className="unit dim">{nat.w}×{nat.h}px</span>}
          </div>
          <div
            className={
              'preview-view' + (crisp ? ' pixelated' : '') + (scrollable ? ' grabbable' : '')
            }
            ref={viewRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            title={t('휠=확대/축소, 드래그=이동')}
          >
            {/* 크기를 알기 전(onLoad 전)에는 상자를 넘지 않도록 CSS로 묶어둔다 */}
            <img
              className={nat ? undefined : 'fitting'}
              src={src}
              alt={alt}
              draggable={false}
              onLoad={(e) => {
                const im = e.currentTarget
                setNat({ w: im.naturalWidth || 300, h: im.naturalHeight || 300 })
              }}
              style={nat ? { width: nat.w * scale, height: nat.h * scale } : undefined}
            />
          </div>
        </>
      ) : (
        children
      )}
    </div>
  )
}
