import { useEffect, useRef, useState } from 'react'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import {
  rasterToSvg, imageToRaster, isSvgFile, isRasterFile, isImageFile,
  extForFormat, formatBytes,
} from '../lib/convert'
import {
  TraceOptions, RasterOutOptions,
  DEFAULT_TRACE, DEFAULT_RASTER_OUT, traceOptionsFrom,
} from './OptionControls'

const MODES = [
  {
    id: 'toSvg',
    label: '이미지 → SVG',
    desc: '비트맵 이미지(PNG/JPG 등)를 벡터 SVG로 변환',
    accept: '.png,.jpg,.jpeg,.gif,.bmp,.webp',
    match: isRasterFile,
  },
  {
    id: 'toRaster',
    label: 'SVG → 이미지',
    desc: 'SVG를 PNG/JPG/WEBP/PDF로 변환',
    accept: '.svg,image/svg+xml',
    match: isSvgFile,
  },
  {
    id: 'format',
    label: '포맷 변환',
    desc: '이미지(SVG/PNG/JPG/GIF/BMP/WEBP)를 PNG/JPG/WEBP/PDF로 일괄 변환',
    accept: '.svg,image/svg+xml,.png,.jpg,.jpeg,.gif,.bmp,.webp',
    match: isImageFile,
  },
]

export default function BatchTab() {
  const [mode, setMode] = useState('toSvg')
  const [files, setFiles] = useState([])
  const [items, setItems] = useState([]) // {name, status, error}
  const [trace, setTrace] = useState(DEFAULT_TRACE)
  const [rasterOut, setRasterOut] = useState(DEFAULT_RASTER_OUT)
  const [busy, setBusy] = useState(false)
  const [sampleIdx, setSampleIdx] = useState(-1)
  const [preview, setPreview] = useState(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const fileInputRef = useRef(null)
  const folderInputRef = useRef(null)

  const modeInfo = MODES.find((m) => m.id === mode)

  useEffect(
    () => () => {
      if (preview) {
        URL.revokeObjectURL(preview.origUrl)
        if (preview.resultUrl) URL.revokeObjectURL(preview.resultUrl)
      }
    },
    [preview]
  )

  function switchMode(next) {
    if (next === mode) return
    const match = MODES.find((m) => m.id === next).match
    // 새 모드에 맞는 파일만 유지
    const kept = []
    const keptItems = []
    files.forEach((f, i) => {
      if (match(f)) {
        kept.push(f)
        keptItems.push({ name: items[i]?.name || f.name, status: 'pending' })
      }
    })
    setMode(next)
    setFiles(kept)
    setItems(keptItems)
    setSampleIdx(kept.length ? 0 : -1)
    setPreview(null)
  }

  function addFiles(fileList) {
    const arr = Array.from(fileList).filter(modeInfo.match)
    setFiles((prev) => {
      if (sampleIdx < 0 && arr.length) setSampleIdx(prev.length)
      return [...prev, ...arr]
    })
    setItems((prev) => [...prev, ...arr.map((f) => ({ name: f.name, status: 'pending' }))])
  }

  function clearAll() {
    setFiles([])
    setItems([])
    setSampleIdx(-1)
    setPreview(null)
  }

  async function convertOne(file) {
    if (mode === 'toSvg') {
      const svgstr = await rasterToSvg(file, traceOptionsFrom(trace))
      return {
        blob: new Blob([svgstr], { type: 'image/svg+xml' }),
        name: file.name.replace(/\.[^.]+$/, '') + '.svg',
      }
    }
    // toRaster(SVG 전용) / format(모든 이미지) 모두 imageToRaster 로 처리
    const blob = await imageToRaster(file, rasterOut)
    const ext = extForFormat(rasterOut.format)
    return { blob, name: file.name.replace(/\.[^.]+$/, '') + '.' + ext }
  }

  // 선택한 샘플 파일 하나만 현재 설정으로 변환해 미리보기
  async function runPreview() {
    const file = files[sampleIdx]
    if (!file) return
    setPreviewBusy(true)
    try {
      const { blob, name } = await convertOne(file)
      const isPdf = mode !== 'toSvg' && rasterOut.format === 'pdf'
      setPreview({
        origUrl: URL.createObjectURL(file),
        origName: file.name,
        origSize: file.size,
        resultUrl: isPdf ? null : URL.createObjectURL(blob),
        isPdf,
        name,
        size: blob.size,
      })
    } catch (e) {
      setPreview(null)
      setItems((prev) =>
        prev.map((it, i) =>
          i === sampleIdx ? { ...it, status: 'error', error: e.message || String(e) } : it
        )
      )
    } finally {
      setPreviewBusy(false)
    }
  }

  async function runBatch() {
    if (!files.length) return
    setBusy(true)
    const zip = new JSZip()
    const usedNames = new Set()
    const uniqueName = (name) => {
      if (!usedNames.has(name)) {
        usedNames.add(name)
        return name
      }
      const dot = name.lastIndexOf('.')
      const base = dot > 0 ? name.slice(0, dot) : name
      const ext = dot > 0 ? name.slice(dot) : ''
      let i = 1
      while (usedNames.has(`${base} (${i})${ext}`)) i++
      const n = `${base} (${i})${ext}`
      usedNames.add(n)
      return n
    }

    const nextItems = items.map((it) => ({ ...it, status: 'pending', error: undefined }))
    setItems([...nextItems])

    for (let i = 0; i < files.length; i++) {
      nextItems[i].status = 'processing'
      setItems([...nextItems])
      // UI가 멈추지 않도록 파일마다 한 번씩 양보
      await new Promise((r) => setTimeout(r, 0))
      try {
        const { blob, name } = await convertOne(files[i])
        zip.file(uniqueName(name), blob)
        nextItems[i].status = 'done'
      } catch (e) {
        nextItems[i].status = 'error'
        nextItems[i].error = e.message || String(e)
      }
      setItems([...nextItems])
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' })
    saveAs(zipBlob, mode === 'toSvg' ? 'converted-svg.zip' : 'converted-images.zip')
    setBusy(false)
  }

  const doneCount = items.filter((it) => it.status === 'done').length
  const errorCount = items.filter((it) => it.status === 'error').length
  const sampleFile = files[sampleIdx]

  return (
    <div className="panel">
      <div className="seg">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={'seg-btn' + (mode === m.id ? ' active' : '')}
            onClick={() => switchMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="hint">{modeInfo.desc}</p>

      <div className="actions">
        <button onClick={() => fileInputRef.current?.click()}>파일 여러 개 선택</button>
        <button onClick={() => folderInputRef.current?.click()}>폴더 선택</button>
        <button onClick={clearAll} disabled={!files.length}>목록 비우기</button>
        <input
          ref={fileInputRef} type="file" multiple
          accept={modeInfo.accept}
          style={{ display: 'none' }}
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <input
          ref={folderInputRef} type="file" webkitdirectory="" directory="" multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {mode === 'toSvg' ? (
        <TraceOptions value={trace} onChange={setTrace} />
      ) : (
        <RasterOutOptions value={rasterOut} onChange={setRasterOut} />
      )}

      {items.length > 0 && (
        <>
          <p className="hint">
            파일을 클릭해 미리보기 샘플로 지정한 뒤, 설정을 조절하고 미리보기로 확인하세요
          </p>
          <div className="batch-list">
            {items.map((it, i) => (
              <div
                key={i}
                className={
                  `batch-item batch-${it.status}` + (i === sampleIdx ? ' sample' : '')
                }
                onClick={() => setSampleIdx(i)}
                title="클릭하면 미리보기 샘플로 지정"
              >
                <span className="batch-name">
                  {i === sampleIdx ? '👁 ' : ''}
                  {it.name}
                </span>
                <span className="batch-status">
                  {it.status === 'pending' && '대기'}
                  {it.status === 'processing' && '처리 중...'}
                  {it.status === 'done' && '완료'}
                  {it.status === 'error' && `실패: ${it.error}`}
                </span>
              </div>
            ))}
          </div>
          <p className="summary">
            총 {items.length}개 · 완료 {doneCount} · 실패 {errorCount}
            {busy && ` · 진행률 ${Math.round(((doneCount + errorCount) / items.length) * 100)}%`}
          </p>
        </>
      )}

      <div className="actions">
        <button onClick={runPreview} disabled={!sampleFile || previewBusy || busy}>
          {previewBusy
            ? '미리보기 생성 중...'
            : `설정 미리보기${sampleFile ? ` (${sampleFile.name})` : ''}`}
        </button>
        <button className="primary" onClick={runBatch} disabled={!files.length || busy}>
          {busy ? '변환 중...' : `전체 변환 후 ZIP 다운로드 (${files.length}개)`}
        </button>
      </div>

      {preview && (
        <div className="preview-row">
          <div className="preview-box">
            <div className="preview-label">
              원본: {preview.origName} ({formatBytes(preview.origSize)})
            </div>
            <img src={preview.origUrl} alt="원본 미리보기" />
          </div>
          <div className="preview-box">
            <div className="preview-label">
              결과: {preview.name} ({formatBytes(preview.size)})
            </div>
            {preview.resultUrl ? (
              <img src={preview.resultUrl} alt="변환 결과 미리보기" />
            ) : (
              <div className="pdf-result">📄 PDF — 전체 변환 후 ZIP에서 확인하세요</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
