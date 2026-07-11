import { useState } from 'react'
import { isGradient, makeGradient, gradientMainColor } from './gradients'
import { renderedBounds } from './model'
import { BOOLEAN_OPS } from './booleanOps'

const FONTS = ['sans-serif', 'serif', 'monospace', 'Malgun Gothic', 'Nanum Gothic', 'Arial', 'Georgia']

function FillEditor({ fill, onChange }) {
  const type = fill === 'none' ? 'none' : isGradient(fill) ? fill.kind : 'solid'

  function setType(t) {
    if (t === type) return
    if (t === 'none') onChange('none')
    else if (t === 'solid') onChange(gradientMainColor(fill, '#4f8cff'))
    else onChange(makeGradient(t, gradientMainColor(fill, '#4f8cff')))
  }

  function setStop(i, patch) {
    const stops = fill.stops.map((s, j) => (j === i ? { ...s, ...patch } : s))
    onChange({ ...fill, stops })
  }

  function addStop() {
    const stops = [...fill.stops, { offset: 0.5, color: '#888888' }].sort(
      (a, b) => a.offset - b.offset
    )
    onChange({ ...fill, stops })
  }

  function removeStop(i) {
    if (fill.stops.length <= 2) return
    onChange({ ...fill, stops: fill.stops.filter((_, j) => j !== i) })
  }

  return (
    <div className="prop-group">
      <div className="prop-row">
        <label>칠</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="none">없음</option>
          <option value="solid">단색</option>
          <option value="linear">선형 그라디언트</option>
          <option value="radial">방사형 그라디언트</option>
        </select>
      </div>
      {type === 'solid' && (
        <div className="prop-row">
          <label />
          <input type="color" value={fill} onChange={(e) => onChange(e.target.value)} />
        </div>
      )}
      {(type === 'linear' || type === 'radial') && (
        <>
          {fill.stops.map((s, i) => (
            <div className="prop-row stop-row" key={i}>
              <input type="color" value={s.color} onChange={(e) => setStop(i, { color: e.target.value })} />
              <input
                type="number" min={0} max={100} value={Math.round(s.offset * 100)}
                onChange={(e) => setStop(i, { offset: Math.max(0, Math.min(100, +e.target.value)) / 100 })}
              />
              <span className="unit">%</span>
              <button className="mini" onClick={() => removeStop(i)} disabled={fill.stops.length <= 2}>×</button>
            </div>
          ))}
          <div className="prop-row">
            <label />
            <button className="mini" onClick={addStop}>+ 스톱 추가</button>
          </div>
          {type === 'linear' && (
            <div className="prop-row">
              <label>각도</label>
              <input
                type="range" min={0} max={360} value={((fill.angle % 360) + 360) % 360}
                onChange={(e) => onChange({ ...fill, angle: +e.target.value })}
              />
              <span className="unit">{Math.round(((fill.angle % 360) + 360) % 360)}°</span>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function PropertiesPanel({
  shapes, updateStyle, setShapeProps, setBoundsProp, actions, nodeSelCount = 0,
}) {
  const [colorOpen, setColorOpen] = useState(true)
  const [propOpen, setPropOpen] = useState(true)
  const [simplifyTol, setSimplifyTol] = useState(1)
  const [swatches, setSwatches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('svgstudio-swatches')) || []
    } catch {
      return []
    }
  })

  function addSwatch(color) {
    if (typeof color !== 'string' || color === 'none') return
    setSwatches((prev) => {
      const next = [color, ...prev.filter((c) => c !== color)].slice(0, 10)
      try {
        localStorage.setItem('svgstudio-swatches', JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  if (!shapes.length) {
    return (
      <div className="props">
        <div className="panel-title clickable" onClick={() => setPropOpen((v) => !v)}>
          {propOpen ? '▾' : '▸'} 속성
        </div>
        {propOpen && (
          <>
            <p className="muted">선택된 도형이 없습니다</p>
            <div className="prop-actions">
              <button onClick={actions.selectAll}>전체 선택</button>
            </div>
          </>
        )}
      </div>
    )
  }

  const s = shapes[0]
  const single = shapes.length === 1
  const b = single ? renderedBounds(s) : null
  const booleanable = shapes.filter((sh) => sh.type !== 'text' && sh.type !== 'image')
  const convertible = shapes.some((sh) => ['rect', 'ellipse', 'line'].includes(sh.type))
  const grouped = shapes.some((sh) => sh.groupId)
  const strokeOn = s.stroke !== 'none'

  return (
    <div className="props">
      <div className="panel-title clickable" onClick={() => setColorOpen((v) => !v)}>
        {colorOpen ? '▾' : '▸'} 컬러
      </div>
      {!colorOpen ? null : (
        <>
          {s.type !== 'line' && (
            <FillEditor
              fill={s.fill}
              onChange={(fill) => {
                updateStyle({ fill }, 'fill')
                addSwatch(fill)
              }}
            />
          )}

          <div className="prop-group">
            <div className="prop-row">
              <label>선</label>
              <input
                type="checkbox" checked={strokeOn}
                onChange={(e) =>
                  updateStyle({ stroke: e.target.checked ? '#111827' : 'none' }, 'stroke')
                }
              />
              {strokeOn && (
                <>
                  <input type="color" value={s.stroke}
                    onChange={(e) => {
                      updateStyle({ stroke: e.target.value }, 'stroke')
                      addSwatch(e.target.value)
                    }} />
                  <input type="number" min={0.1} step={0.5} value={s.strokeWidth}
                    onChange={(e) => updateStyle({ strokeWidth: Math.max(0.1, +e.target.value) }, 'stroke-w')} />
                </>
              )}
            </div>
            <div className="prop-row">
              <label>불투명</label>
              <input type="range" min={0} max={1} step={0.01} value={s.opacity}
                onChange={(e) => updateStyle({ opacity: +e.target.value }, 'opacity')} />
              <span className="unit">{Math.round(s.opacity * 100)}%</span>
            </div>
            {swatches.length > 0 && (
              <div className="prop-row">
                <label title="클릭=칠, Shift+클릭=선">최근</label>
                <div className="swatches">
                  {swatches.map((c) => (
                    <button
                      key={c}
                      className="swatch"
                      style={{ background: c }}
                      title={`${c} — 클릭=칠, Shift+클릭=선`}
                      onClick={(e) => {
                        if (e.shiftKey) updateStyle({ stroke: c }, 'stroke')
                        else updateStyle({ fill: c }, 'fill')
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <div className="panel-title clickable" onClick={() => setPropOpen((v) => !v)}>
        {propOpen ? '▾' : '▸'} 속성 {shapes.length > 1 ? `(${shapes.length}개 선택)` : `— ${s.name}`}
      </div>
      {!propOpen ? null : (
        <>
      {single && b && (
        <div className="prop-group">
          <div className="prop-row four">
            <label>X</label>
            <input type="number" value={Math.round(b.x)} onChange={(e) => setBoundsProp('x', +e.target.value)} />
            <label>Y</label>
            <input type="number" value={Math.round(b.y)} onChange={(e) => setBoundsProp('y', +e.target.value)} />
          </div>
          <div className="prop-row four">
            <label>W</label>
            <input type="number" min={1} value={Math.round(b.w)} onChange={(e) => setBoundsProp('w', +e.target.value)} />
            <label>H</label>
            <input type="number" min={1} value={Math.round(b.h)} onChange={(e) => setBoundsProp('h', +e.target.value)} />
          </div>
          {!['path', 'line'].includes(s.type) && (
            <div className="prop-row">
              <label>회전</label>
              <input type="number" value={Math.round(s.rotation || 0)}
                onChange={(e) => setShapeProps(s.id, { rotation: +e.target.value % 360 }, 'rotation')} />
              <span className="unit">°</span>
            </div>
          )}
          {s.type === 'rect' && (
            <div className="prop-row">
              <label>모서리</label>
              <input type="number" min={0} value={s.rx || 0}
                onChange={(e) => setShapeProps(s.id, { rx: Math.max(0, +e.target.value) }, 'rx')} />
            </div>
          )}
        </div>
      )}

      {single && s.type === 'text' && (
        <div className="prop-group">
          <div className="prop-row">
            <label>내용</label>
            <input type="text" value={s.text}
              onChange={(e) => setShapeProps(s.id, { text: e.target.value }, 'text')} />
          </div>
          <div className="prop-row">
            <label>크기</label>
            <input type="number" min={1} value={Math.round(s.fontSize)}
              onChange={(e) => setShapeProps(s.id, { fontSize: Math.max(1, +e.target.value) }, 'font')} />
            <select value={s.fontWeight}
              onChange={(e) => setShapeProps(s.id, { fontWeight: e.target.value }, 'font')}>
              <option value="normal">보통</option>
              <option value="bold">굵게</option>
            </select>
          </div>
          <div className="prop-row">
            <label>글꼴</label>
            <select value={s.fontFamily}
              onChange={(e) => setShapeProps(s.id, { fontFamily: e.target.value }, 'font')}>
              {FONTS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {shapes.some((sh) => sh.type === 'path') && (
        <div className="prop-group">
          <div className="prop-label">단순화</div>
          <div className="prop-row">
            <label title="원본에서 벗어나도 되는 최대 거리 — 클수록 앵커가 많이 줄어듭니다">허용 오차</label>
            <input
              type="range" min={0.2} max={5} step={0.1} value={simplifyTol}
              onChange={(e) => setSimplifyTol(+e.target.value)}
            />
            <span className="unit">{simplifyTol.toFixed(1)}px</span>
          </div>
          <div className="prop-actions">
            <button
              title="코너는 유지하고 곡선을 다시 적합해 앵커 수를 줄입니다"
              onClick={() => actions.simplify(simplifyTol)}
            >
              {nodeSelCount >= 3 ? `선택 앵커 단순화 (${nodeSelCount}개)` : '패스 단순화'}
            </button>
          </div>
        </div>
      )}

      {booleanable.length >= 2 && (
        <div className="prop-group">
          <div className="prop-label">패스파인더</div>
          <div className="prop-actions">
            {BOOLEAN_OPS.map(({ op, label }) => (
              <button key={op} onClick={() => actions.boolean(op)}>{label}</button>
            ))}
          </div>
        </div>
      )}

      <div className="prop-actions">
        {convertible && <button onClick={actions.toPath}>패스로 변환</button>}
        {shapes.length >= 2 && <button onClick={actions.group}>그룹 (Ctrl+G)</button>}
        {grouped && <button onClick={actions.ungroup}>그룹 해제</button>}
        <button onClick={actions.duplicate}>복제 (Ctrl+D)</button>
        <button className="danger" onClick={actions.remove}>삭제 (Del)</button>
      </div>
        </>
      )}
    </div>
  )
}
