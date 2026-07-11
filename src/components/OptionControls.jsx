import { TRACE_PRESETS } from '../lib/convert'

export const DEFAULT_TRACE = { preset: 'default', colors: 16, simplify: 1, noise: 8 }

export function traceOptionsFrom(t) {
  const preset = TRACE_PRESETS[t.preset]?.options || {}
  return {
    ...preset,
    numberofcolors: t.colors,
    ltres: t.simplify,
    qtres: t.simplify,
    pathomit: t.noise,
  }
}

// 래스터 → SVG 트레이싱 정교함 조절
export function TraceOptions({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch })

  function applyPreset(key) {
    const o = TRACE_PRESETS[key].options
    set({ preset: key, colors: o.numberofcolors, simplify: o.ltres, noise: o.pathomit })
  }

  return (
    <div className="options-box">
      <div className="prop-row">
        <label>프리셋</label>
        <select value={value.preset} onChange={(e) => applyPreset(e.target.value)}>
          {Object.entries(TRACE_PRESETS).map(([k, p]) => (
            <option key={k} value={k}>{p.label}</option>
          ))}
        </select>
      </div>
      <div className="prop-row">
        <label>색상 수</label>
        <input type="range" min={2} max={64} step={1} value={value.colors}
          onChange={(e) => set({ colors: +e.target.value })} />
        <span className="unit">{value.colors}</span>
      </div>
      <div className="prop-row">
        <label>단순화</label>
        <input type="range" min={0} max={10} step={0.5} value={value.simplify}
          onChange={(e) => set({ simplify: +e.target.value })} />
        <span className="unit">{value.simplify}</span>
      </div>
      <div className="prop-row">
        <label>잡음 제거</label>
        <input type="range" min={0} max={40} step={1} value={value.noise}
          onChange={(e) => set({ noise: +e.target.value })} />
        <span className="unit">{value.noise}</span>
      </div>
      <p className="muted small">
        색상 수↑·단순화↓ = 정교하지만 파일이 커짐 / 색상 수↓·단순화↑ = 단순하고 가벼움
      </p>
    </div>
  )
}

export const DEFAULT_RASTER_OUT = {
  format: 'png', quality: 0.92,
  sizeMode: 'scale', scale: 1, width: 1024, height: 1024, keepRatio: true,
}

// SVG → 래스터 출력 옵션
export function RasterOutOptions({ value, onChange }) {
  return <ImageOutOptions value={value} onChange={onChange} />
}

const SIZE_MODES = [
  ['scale', '배율 (%)'],
  ['width', '가로 기준 — 비율 유지'],
  ['height', '세로 기준 — 비율 유지'],
  ['exact', '정확한 크기 지정'],
]

// 이미지(SVG/PNG/JPG/…) → 이미지/PDF 출력 옵션
export function ImageOutOptions({ value, onChange, formats }) {
  const set = (patch) => onChange({ ...value, ...patch })
  const opts = formats || [
    ['png', 'PNG'], ['jpeg', 'JPG'], ['webp', 'WEBP'], ['pdf', 'PDF'],
  ]
  const lossy = value.format === 'jpeg' || value.format === 'webp' || value.format === 'pdf'
  const mode = value.sizeMode || 'scale'
  const numInput = (key, val) => (
    <input
      type="number" min={1} max={10000} value={val}
      onChange={(e) => set({ [key]: Math.max(1, Math.min(10000, +e.target.value || 1)) })}
    />
  )
  return (
    <div className="options-box">
      <div className="prop-row">
        <label>출력 형식</label>
        <select value={value.format} onChange={(e) => set({ format: e.target.value })}>
          {opts.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      <div className="prop-row">
        <label>크기</label>
        <select value={mode} onChange={(e) => set({ sizeMode: e.target.value })}>
          {SIZE_MODES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {mode === 'scale' && (
        <div className="prop-row">
          <label>배율</label>
          <input
            type="number" min={1} max={1600} step={1}
            value={Math.round((value.scale || 1) * 100)}
            onChange={(e) =>
              set({ scale: Math.max(1, Math.min(1600, +e.target.value || 100)) / 100 })}
          />
          <span className="unit">%</span>
          {[0.5, 1, 2, 4].map((k) => (
            <button
              key={k} className={'mini' + (value.scale === k ? ' active' : '')}
              onClick={() => set({ scale: k })}
            >
              {k}×
            </button>
          ))}
        </div>
      )}
      {mode === 'width' && (
        <div className="prop-row">
          <label>가로</label>
          {numInput('width', value.width || 1024)}
          <span className="unit">px (세로는 비율에 맞게 자동)</span>
        </div>
      )}
      {mode === 'height' && (
        <div className="prop-row">
          <label>세로</label>
          {numInput('height', value.height || 1024)}
          <span className="unit">px (가로는 비율에 맞게 자동)</span>
        </div>
      )}
      {mode === 'exact' && (
        <>
          <div className="prop-row">
            <label>크기</label>
            {numInput('width', value.width || 1024)}
            ×
            {numInput('height', value.height || 1024)}
            <span className="unit">px</span>
          </div>
          <div className="prop-row">
            <label>비율 유지</label>
            <input
              type="checkbox" checked={value.keepRatio !== false}
              onChange={(e) => set({ keepRatio: e.target.checked })}
            />
            <span className="unit">
              {value.keepRatio !== false ? '지정 크기 안에 맞춤 (빈 공간 없이)' : '비율 무시하고 늘림'}
            </span>
          </div>
        </>
      )}
      {lossy && (
        <div className="prop-row">
          <label>품질</label>
          <input type="range" min={0.1} max={1} step={0.01} value={value.quality ?? 0.92}
            onChange={(e) => set({ quality: +e.target.value })} />
          <span className="unit">{Math.round((value.quality ?? 0.92) * 100)}%</span>
        </div>
      )}
      {value.format === 'pdf' && (
        <p className="muted small">PDF는 이미지를 한 페이지에 담습니다 (JPEG 압축).</p>
      )}
    </div>
  )
}
