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

export const DEFAULT_RASTER_OUT = { format: 'png', scale: 1 }

// SVG → 래스터 출력 옵션
export function RasterOutOptions({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <div className="options-box">
      <div className="prop-row">
        <label>출력 형식</label>
        <select value={value.format} onChange={(e) => set({ format: e.target.value })}>
          <option value="png">PNG</option>
          <option value="jpeg">JPG</option>
          <option value="webp">WEBP</option>
        </select>
      </div>
      <div className="prop-row">
        <label>배율</label>
        <select value={value.scale} onChange={(e) => set({ scale: +e.target.value })}>
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
          <option value={4}>4×</option>
        </select>
      </div>
    </div>
  )
}
