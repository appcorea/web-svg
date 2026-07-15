import {
  TRACE_PRESETS, PIXEL_PALETTES, DEFAULT_PIXEL, DEFAULT_BG_REMOVE, DEFAULT_OUTLINE,
} from '../lib/convert'
import { useT } from '../i18n'

export { DEFAULT_PIXEL, DEFAULT_BG_REMOVE, DEFAULT_OUTLINE }

// 배경 제거 옵션
export function BgRemoveOptions({ value, onChange }) {
  const { t } = useT()
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <div className="options-box">
      <div className="prop-row">
        <label>{t('배경 제거')}</label>
        <input type="checkbox" checked={!!value.enabled}
          onChange={(e) => set({ enabled: e.target.checked })} />
        <span className="unit">{t('단색 배경을 투명하게 (PNG·WEBP에서 유지)')}</span>
      </div>
      {value.enabled && (
        <>
          <div className="prop-row">
            <label>{t('대상 색')}</label>
            <select value={value.mode} onChange={(e) => set({ mode: e.target.value })}>
              <option value="auto">{t('자동 감지 (가장자리 색)')}</option>
              <option value="color">{t('직접 지정')}</option>
            </select>
            {value.mode === 'color' && (
              <input type="color" value={value.color}
                onChange={(e) => set({ color: e.target.value })} />
            )}
          </div>
          <div className="prop-row">
            <label>{t('허용 오차')}</label>
            <input type="range" min={0} max={100} step={1} value={value.tolerance}
              onChange={(e) => set({ tolerance: +e.target.value })} />
            <span className="unit">{value.tolerance}</span>
          </div>
          <div className="prop-row">
            <label>{t('연결된 곳만')}</label>
            <input type="checkbox" checked={value.edgesOnly !== false}
              onChange={(e) => set({ edgesOnly: e.target.checked })} />
            <span className="unit">{t('가장자리에서 이어진 배경만 지움 (안쪽 같은 색은 보존)')}</span>
          </div>
          <div className="prop-row">
            <label>{t('가장자리')}</label>
            <input type="range" min={0} max={4} step={1} value={value.feather}
              onChange={(e) => set({ feather: +e.target.value })} />
            <span className="unit">
              {value.feather ? t('{n}px 부드럽게', { n: value.feather }) : t('선명하게')}
            </span>
          </div>
          <p className="muted small">
            {t('허용 오차↑ = 비슷한 색까지 제거 / JPG·PDF는 투명을 지원하지 않아 흰색으로 채워집니다')}
          </p>
        </>
      )}
    </div>
  )
}

const OUTLINE_POS = [
  ['outside', '바깥'],
  ['center', '가운데'],
  ['inside', '안쪽'],
]

// 테두리선 옵션
export function OutlineOptions({ value, onChange }) {
  const { t } = useT()
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <div className="options-box">
      <div className="prop-row">
        <label>{t('테두리선')}</label>
        <input type="checkbox" checked={!!value.enabled}
          onChange={(e) => set({ enabled: e.target.checked })} />
        <span className="unit">{t('불투명 영역을 따라 외곽선을 그립니다')}</span>
      </div>
      {value.enabled && (
        <>
          <div className="prop-row">
            <label>{t('두께')}</label>
            <input type="range" min={1} max={32} step={1} value={value.width}
              onChange={(e) => set({ width: +e.target.value })} />
            <span className="unit">{value.width}px</span>
          </div>
          <div className="prop-row">
            <label>{t('색상')}</label>
            <input type="color" value={value.color}
              onChange={(e) => set({ color: e.target.value })} />
            <label>{t('위치')}</label>
            <select value={value.position} onChange={(e) => set({ position: e.target.value })}>
              {OUTLINE_POS.map(([v, l]) => (
                <option key={v} value={v}>{t(l)}</option>
              ))}
            </select>
          </div>
          <p className="muted small">
            {t('배경 제거와 함께 쓰면 스티커 외곽선이 됩니다. 투명한 곳이 없는 이미지는 "안쪽"으로 액자 테두리를 만들 수 있습니다.')}
          </p>
        </>
      )}
    </div>
  )
}

// 픽셀화 필터 옵션
export function PixelOptions({ value, onChange, info }) {
  const { t } = useT()
  const set = (patch) => onChange({ ...value, ...patch })
  const quantized = value.palette && value.palette !== 'none'
  const tunable = value.palette === 'auto' || value.palette === 'bw'
  return (
    <div className="options-box">
      <div className="prop-row">
        <label>{t('픽셀 크기')}</label>
        <input type="range" min={1} max={64} step={1} value={value.pixelSize}
          onChange={(e) => set({ pixelSize: +e.target.value })} />
        <span className="unit">{value.pixelSize}px</span>
        {[4, 8, 16, 32].map((k) => (
          <button
            key={k} className={'mini' + (value.pixelSize === k ? ' active' : '')}
            onClick={() => set({ pixelSize: k })}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="prop-row">
        <label>{t('팔레트')}</label>
        <select value={value.palette} onChange={(e) => set({ palette: e.target.value })}>
          {Object.entries(PIXEL_PALETTES).map(([k, p]) => (
            <option key={k} value={k}>{t(p.label)}</option>
          ))}
        </select>
        {PIXEL_PALETTES[value.palette]?.colors && (
          <span className="palette-chips">
            {PIXEL_PALETTES[value.palette].colors.map((c, i) => (
              <span key={i} className="palette-chip" style={{ background: `rgb(${c.join(',')})` }} />
            ))}
          </span>
        )}
      </div>
      {tunable && (
        <div className="prop-row">
          <label>{t('색상 수')}</label>
          <input type="range" min={2} max={64} step={1} value={value.colors}
            onChange={(e) => set({ colors: +e.target.value })} />
          <span className="unit">{value.colors}</span>
        </div>
      )}
      {quantized && (
        <div className="prop-row">
          <label>{t('디더링')}</label>
          <input type="checkbox" checked={!!value.dither}
            onChange={(e) => set({ dither: e.target.checked })} />
          <span className="unit">{t('색을 섞어 그라데이션을 살립니다 (Floyd–Steinberg)')}</span>
        </div>
      )}
      {info && <p className="muted small">{info}</p>}
      <p className="muted small">
        {t('픽셀 크기↑ = 굵은 도트 / 팔레트·색상 수↓ = 레트로 게임 느낌')}
      </p>
    </div>
  )
}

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
  const { t } = useT()
  const set = (patch) => onChange({ ...value, ...patch })

  function applyPreset(key) {
    const o = TRACE_PRESETS[key].options
    set({ preset: key, colors: o.numberofcolors, simplify: o.ltres, noise: o.pathomit })
  }

  return (
    <div className="options-box">
      <div className="prop-row">
        <label>{t('프리셋')}</label>
        <select value={value.preset} onChange={(e) => applyPreset(e.target.value)}>
          {Object.entries(TRACE_PRESETS).map(([k, p]) => (
            <option key={k} value={k}>{t(p.label)}</option>
          ))}
        </select>
      </div>
      <div className="prop-row">
        <label>{t('색상 수')}</label>
        <input type="range" min={2} max={64} step={1} value={value.colors}
          onChange={(e) => set({ colors: +e.target.value })} />
        <span className="unit">{value.colors}</span>
      </div>
      <div className="prop-row">
        <label>{t('단순화')}</label>
        <input type="range" min={0} max={10} step={0.5} value={value.simplify}
          onChange={(e) => set({ simplify: +e.target.value })} />
        <span className="unit">{value.simplify}</span>
      </div>
      <div className="prop-row">
        <label>{t('잡음 제거')}</label>
        <input type="range" min={0} max={40} step={1} value={value.noise}
          onChange={(e) => set({ noise: +e.target.value })} />
        <span className="unit">{value.noise}</span>
      </div>
      <p className="muted small">
        {t('색상 수↑·단순화↓ = 정교하지만 파일이 커짐 / 색상 수↓·단순화↑ = 단순하고 가벼움')}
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
  const { t } = useT()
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
        <label>{t('출력 형식')}</label>
        <select value={value.format} onChange={(e) => set({ format: e.target.value })}>
          {opts.map(([v, l]) => (
            <option key={v} value={v}>{t(l)}</option>
          ))}
        </select>
      </div>
      <div className="prop-row">
        <label>{t('크기')}</label>
        <select value={mode} onChange={(e) => set({ sizeMode: e.target.value })}>
          {SIZE_MODES.map(([v, l]) => (
            <option key={v} value={v}>{t(l)}</option>
          ))}
        </select>
      </div>
      {mode === 'scale' && (
        <div className="prop-row">
          <label>{t('배율')}</label>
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
          <label>{t('가로')}</label>
          {numInput('width', value.width || 1024)}
          <span className="unit">{t('px (세로는 비율에 맞게 자동)')}</span>
        </div>
      )}
      {mode === 'height' && (
        <div className="prop-row">
          <label>{t('세로')}</label>
          {numInput('height', value.height || 1024)}
          <span className="unit">{t('px (가로는 비율에 맞게 자동)')}</span>
        </div>
      )}
      {mode === 'exact' && (
        <>
          <div className="prop-row">
            <label>{t('크기')}</label>
            {numInput('width', value.width || 1024)}
            ×
            {numInput('height', value.height || 1024)}
            <span className="unit">px</span>
          </div>
          <div className="prop-row">
            <label>{t('비율 유지')}</label>
            <input
              type="checkbox" checked={value.keepRatio !== false}
              onChange={(e) => set({ keepRatio: e.target.checked })}
            />
            <span className="unit">
              {value.keepRatio !== false
                ? t('지정 크기 안에 맞춤 (빈 공간 없이)')
                : t('비율 무시하고 늘림')}
            </span>
          </div>
        </>
      )}
      {lossy && (
        <div className="prop-row">
          <label>{t('품질')}</label>
          <input type="range" min={0.1} max={1} step={0.01} value={value.quality ?? 0.92}
            onChange={(e) => set({ quality: +e.target.value })} />
          <span className="unit">{Math.round((value.quality ?? 0.92) * 100)}%</span>
        </div>
      )}
      {value.format === 'pdf' && (
        <p className="muted small">{t('PDF는 이미지를 한 페이지에 담습니다 (JPEG 압축).')}</p>
      )}
    </div>
  )
}
