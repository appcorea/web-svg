import { useEffect, useRef, useState } from 'react'
import {
  rasterToSvg, imageToRaster, isSvgFile, isImageFile,
  extForFormat, downloadBlob, formatBytes,
} from '../lib/convert'
import {
  TraceOptions, ImageOutOptions, DEFAULT_TRACE, DEFAULT_RASTER_OUT, traceOptionsFrom,
} from './OptionControls'

export default function ConvertTab() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [result, setResult] = useState(null) // {blob, url, name, svgText?}
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [trace, setTrace] = useState(DEFAULT_TRACE)
  const [rasterOut, setRasterOut] = useState(DEFAULT_RASTER_OUT)
  const [showCode, setShowCode] = useState(false)
  // 래스터 입력일 때: 'vectorize'(→SVG) 또는 'format'(→PNG/JPG/…/PDF)
  const [rasterMode, setRasterMode] = useState('vectorize')
  const inputRef = useRef(null)

  // URL 정리
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl])
  useEffect(() => () => result?.url && URL.revokeObjectURL(result.url), [result])

  function handleFile(f) {
    if (!f) return
    if (!isImageFile(f)) {
      setError('지원하지 않는 파일 형식입니다. (SVG, PNG, JPG, GIF, BMP, WEBP)')
      return
    }
    setFile(f)
    setPreviewUrl(URL.createObjectURL(f))
    setResult(null)
    setShowCode(false)
    setError('')
  }

  async function handleConvert() {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      // 래스터 → SVG 벡터화
      if (!isSvgFile(file) && rasterMode === 'vectorize') {
        const svgText = await rasterToSvg(file, traceOptionsFrom(trace))
        const blob = new Blob([svgText], { type: 'image/svg+xml' })
        setResult({
          blob,
          url: URL.createObjectURL(blob),
          name: file.name.replace(/\.[^.]+$/, '') + '.svg',
          svgText,
        })
      } else {
        // SVG/래스터 → PNG/JPG/WEBP/PDF (포맷 변환)
        const blob = await imageToRaster(file, rasterOut)
        const ext = extForFormat(rasterOut.format)
        setResult({
          blob,
          url: rasterOut.format === 'pdf' ? null : URL.createObjectURL(blob),
          name: file.name.replace(/\.[^.]+$/, '') + '.' + ext,
        })
      }
    } catch (e) {
      setError('변환 실패: ' + (e.message || e))
    } finally {
      setBusy(false)
    }
  }

  const isSvg = file && isSvgFile(file)
  const isRaster = file && !isSvg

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
          <span>SVG 또는 이미지(PNG/JPG 등) 파일을 드래그하거나 클릭해서 선택하세요</span>
        )}
        <input
          ref={inputRef} type="file"
          accept=".svg,image/svg+xml,.png,.jpg,.jpeg,.gif,.bmp,.webp"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>

      {isRaster && (
        <>
          <div className="seg">
            <button
              className={'seg-btn' + (rasterMode === 'vectorize' ? ' active' : '')}
              onClick={() => { setRasterMode('vectorize'); setResult(null) }}
            >
              SVG로 벡터화
            </button>
            <button
              className={'seg-btn' + (rasterMode === 'format' ? ' active' : '')}
              onClick={() => { setRasterMode('format'); setResult(null) }}
            >
              포맷 변환 (PNG/JPG/PDF)
            </button>
          </div>
          {rasterMode === 'vectorize' ? (
            <>
              <p className="hint">이미지 → SVG 벡터화 — 슬라이더로 정교함을 조절한 뒤 적용을 누르세요</p>
              <TraceOptions value={trace} onChange={setTrace} />
            </>
          ) : (
            <>
              <p className="hint">이미지 → PNG/JPG/WEBP/PDF 포맷 변환</p>
              <ImageOutOptions value={rasterOut} onChange={setRasterOut} />
            </>
          )}
        </>
      )}
      {isSvg && (
        <>
          <p className="hint">SVG → PNG/JPG/WEBP/PDF 변환</p>
          <ImageOutOptions value={rasterOut} onChange={setRasterOut} />
        </>
      )}

      {file && (
        <div className="actions">
          <button className="primary" onClick={handleConvert} disabled={busy}>
            {busy ? '변환 중...' : result ? '다시 적용' : '적용 (변환)'}
          </button>
          <button onClick={() => result && downloadBlob(result.blob, result.name)} disabled={!result}>
            다운로드
          </button>
          {result?.svgText && (
            <>
              <button onClick={() => setShowCode((v) => !v)}>
                {showCode ? '코드 숨기기' : 'SVG 코드 보기'}
              </button>
              <button onClick={() => navigator.clipboard.writeText(result.svgText)}>
                코드 복사
              </button>
            </>
          )}
        </div>
      )}

      <div className="preview-row">
        {previewUrl && (
          <div className="preview-box">
            <div className="preview-label">원본 {file && `(${formatBytes(file.size)})`}</div>
            <img src={previewUrl} alt="원본 미리보기" />
          </div>
        )}
        {result && (
          <div className="preview-box">
            <div className="preview-label">
              결과: {result.name} ({formatBytes(result.blob.size)})
            </div>
            {result.url ? (
              <img src={result.url} alt="변환 결과 미리보기" />
            ) : (
              <div className="pdf-result">
                📄 PDF 생성 완료 — 다운로드로 저장하세요
              </div>
            )}
          </div>
        )}
      </div>

      {showCode && result?.svgText && (
        <textarea className="code-view" readOnly value={result.svgText} spellCheck={false} />
      )}

      {error && <p className="error">{error}</p>}
    </div>
  )
}
