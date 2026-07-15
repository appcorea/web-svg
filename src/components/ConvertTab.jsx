import { useEffect, useRef, useState } from 'react'
import {
  rasterToSvg, imageToRaster, isSvgFile, isImageFile,
  extForFormat, downloadBlob, formatBytes,
} from '../lib/convert'
import {
  TraceOptions, ImageOutOptions, PixelOptions, BgRemoveOptions, OutlineOptions,
  DEFAULT_TRACE, DEFAULT_RASTER_OUT, DEFAULT_PIXEL, DEFAULT_BG_REMOVE, DEFAULT_OUTLINE,
  traceOptionsFrom,
} from './OptionControls'
import PreviewBox from './PreviewBox'
import { useT } from '../i18n'

export default function ConvertTab() {
  const { t } = useT()
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [result, setResult] = useState(null) // {blob, url, name, svgText?}
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [trace, setTrace] = useState(DEFAULT_TRACE)
  const [rasterOut, setRasterOut] = useState(DEFAULT_RASTER_OUT)
  const [pixel, setPixel] = useState(DEFAULT_PIXEL)
  const [bgRemove, setBgRemove] = useState(DEFAULT_BG_REMOVE)
  const [outline, setOutline] = useState(DEFAULT_OUTLINE)
  const [showCode, setShowCode] = useState(false)
  // 'vectorize'(→SVG) / 'format'(→PNG/JPG/…/PDF) / 'pixelate'(픽셀 필터)
  const [mode, setMode] = useState('vectorize')
  const inputRef = useRef(null)
  const genRef = useRef(0)

  // URL 정리
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl])
  useEffect(() => () => result?.url && URL.revokeObjectURL(result.url), [result])

  function handleFile(f) {
    if (!f) return
    if (!isImageFile(f)) {
      setError(t('지원하지 않는 파일 형식입니다. (SVG, PNG, JPG, GIF, BMP, WEBP)'))
      return
    }
    setFile(f)
    setPreviewUrl(URL.createObjectURL(f))
    setResult(null)
    setShowCode(false)
    setError('')
  }

  const isSvg = file && isSvgFile(file)
  const isRaster = file && !isSvg
  // SVG 입력에는 벡터화가 없으므로 포맷 변환으로 대체
  const effMode = isRaster || mode !== 'vectorize' ? mode : 'format'
  const base = file ? file.name.replace(/\.[^.]+$/, '') : ''

  async function handleConvert() {
    if (!file) return
    const gen = ++genRef.current
    setBusy(true)
    setError('')
    try {
      let next
      if (effMode === 'vectorize') {
        const svgText = await rasterToSvg(file, traceOptionsFrom(trace), { bgRemove, outline })
        const blob = new Blob([svgText], { type: 'image/svg+xml' })
        next = { blob, name: base + '.svg', svgText }
      } else {
        // SVG/래스터 → PNG/JPG/WEBP/PDF (+ 배경 제거·픽셀·테두리 필터)
        const blob = await imageToRaster(file, {
          ...rasterOut,
          pixel: effMode === 'pixelate' ? pixel : null,
          bgRemove,
          outline,
        })
        const suffix = effMode === 'pixelate' ? '-pixel' : ''
        next = { blob, name: base + suffix + '.' + extForFormat(rasterOut.format) }
      }
      if (gen !== genRef.current) return // 최신 요청이 아니면 버린다
      setResult({
        ...next,
        url: next.blob.type === 'application/pdf' ? null : URL.createObjectURL(next.blob),
      })
    } catch (e) {
      if (gen === genRef.current) setError(t('변환 실패: {msg}', { msg: e.message || e }))
    } finally {
      if (gen === genRef.current) setBusy(false)
    }
  }

  // 필터(픽셀/배경 제거/테두리)를 쓰는 동안엔 옵션을 바꾸면 미리보기가 자동 갱신된다
  const liveFilter = effMode === 'pixelate' || bgRemove.enabled || outline.enabled
  useEffect(() => {
    if (!file || effMode === 'vectorize' || !liveFilter) return
    const timer = setTimeout(handleConvert, 250)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, effMode, liveFilter, pixel, bgRemove, outline, rasterOut])

  return (
    <div className="panel">
      <div
        className="dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          handleFile(e.dataTransfer.files[0])
        }}
        onClick={() => inputRef.current?.click()}
      >
        {file ? (
          <span>
            {file.name} <em>({formatBytes(file.size)})</em>
          </span>
        ) : (
          <span>{t('SVG 또는 이미지(PNG/JPG 등) 파일을 드래그하거나 클릭해서 선택하세요')}</span>
        )}
        <input
          ref={inputRef} type="file"
          accept=".svg,image/svg+xml,.png,.jpg,.jpeg,.gif,.bmp,.webp"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>

      {file && (
        <>
          <div className="seg">
            {[
              isRaster && ['vectorize', t('SVG로 벡터화')],
              ['format', t('포맷 변환 (PNG/JPG/PDF)')],
              ['pixelate', t('픽셀 필터')],
            ]
              .filter(Boolean)
              .map(([id, label]) => (
                <button
                  key={id}
                  className={'seg-btn' + (effMode === id ? ' active' : '')}
                  onClick={() => { setMode(id); setResult(null) }}
                >
                  {label}
                </button>
              ))}
          </div>
          <p className="hint">
            {effMode === 'vectorize'
              ? t('이미지 → SVG 벡터화 — 슬라이더로 정교함을 조절한 뒤 적용을 누르세요')
              : effMode === 'pixelate'
                ? t('픽셀 필터 — 옵션을 바꾸면 오른쪽 미리보기가 자동으로 갱신됩니다')
                : isSvg
                  ? t('SVG → PNG/JPG/WEBP/PDF 포맷 변환')
                  : t('이미지 → PNG/JPG/WEBP/PDF 포맷 변환')}
            {busy && effMode !== 'vectorize' && ` · ${t('미리보기 생성 중...')}`}
          </p>
          {effMode === 'vectorize' && <TraceOptions value={trace} onChange={setTrace} />}
          {effMode === 'pixelate' && <PixelOptions value={pixel} onChange={setPixel} />}
          {/* 배경 제거·테두리선은 모든 모드에 적용된다 (벡터화는 트레이싱 전에 처리) */}
          <BgRemoveOptions value={bgRemove} onChange={setBgRemove} />
          <OutlineOptions value={outline} onChange={setOutline} />
          {effMode !== 'vectorize' && (
            <ImageOutOptions value={rasterOut} onChange={setRasterOut} />
          )}
        </>
      )}

      {file && (
        <div className="actions">
          <button className="primary" onClick={handleConvert} disabled={busy}>
            {busy ? t('변환 중...') : result ? t('다시 적용') : t('적용 (변환)')}
          </button>
          <button onClick={() => result && downloadBlob(result.blob, result.name)} disabled={!result}>
            {t('다운로드')}
          </button>
          {result?.svgText && (
            <>
              <button onClick={() => setShowCode((v) => !v)}>
                {showCode ? t('코드 숨기기') : t('SVG 코드 보기')}
              </button>
              <button onClick={() => navigator.clipboard.writeText(result.svgText)}>
                {t('코드 복사')}
              </button>
            </>
          )}
        </div>
      )}

      <div className="preview-row">
        {previewUrl && (
          <PreviewBox
            label={file ? t('원본 ({size})', { size: formatBytes(file.size) }) : t('원본')}
            src={previewUrl}
            alt={t('원본 미리보기')}
          />
        )}
        {result && (
          <PreviewBox
            label={t('결과: {name} ({size})', {
              name: result.name,
              size: formatBytes(result.blob.size),
            })}
            src={result.url}
            alt={t('변환 결과 미리보기')}
            pixelated={effMode === 'pixelate'}
          >
            <div className="pdf-result">{t('📄 PDF 생성 완료 — 다운로드로 저장하세요')}</div>
          </PreviewBox>
        )}
      </div>

      {showCode && result?.svgText && (
        <textarea className="code-view" readOnly value={result.svgText} spellCheck={false} />
      )}

      {error && <p className="error">{error}</p>}
    </div>
  )
}
