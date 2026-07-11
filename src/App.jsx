import { useState } from 'react'
import ConvertTab from './components/ConvertTab'
import BatchTab from './components/BatchTab'
import EditorTab from './editor/EditorTab'
import { version } from '../package.json'
import './App.css'

const TABS = [
  { id: 'convert', label: '변환' },
  { id: 'batch', label: '배치' },
  { id: 'editor', label: '편집기' },
]

const CREDITS = [
  ['React', 'UI 프레임워크', 'MIT', 'https://react.dev'],
  ['ImageTracer.js', '비트맵 → SVG 벡터화', 'Unlicense', 'https://github.com/jankovicsandras/imagetracerjs'],
  ['Paper.js', '패스 불리언 연산', 'MIT', 'http://paperjs.org'],
  ['svgpath', 'SVG 패스 파싱/변환', 'MIT', 'https://github.com/fontello/svgpath'],
  ['JSZip', 'ZIP 생성', 'MIT', 'https://stuk.github.io/jszip/'],
  ['FileSaver.js', '파일 저장', 'MIT', 'https://github.com/eligrey/FileSaver.js'],
  ['Vite', '빌드 도구', 'MIT', 'https://vite.dev'],
]

function App() {
  const [tab, setTab] = useState('convert')
  const [creditsOpen, setCreditsOpen] = useState(false)

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          SVG Studio <span className="version">v{version}</span>
        </h1>
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? 'tab active' : 'tab'}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <button className="tab credits-btn" onClick={() => setCreditsOpen(true)}>
          오픈소스
        </button>
      </header>
      <main className="app-main">
        {tab === 'convert' && <ConvertTab />}
        {tab === 'batch' && <BatchTab />}
        <div style={{ display: tab === 'editor' ? 'contents' : 'none' }}>
          <EditorTab />
        </div>
      </main>

      {creditsOpen && (
        <div className="modal-backdrop" onClick={() => setCreditsOpen(false)}>
          <div className="modal credits-modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-title">오픈소스 라이브러리</div>
            <p className="muted small credits-intro">
              이 앱은 아래 오픈소스 라이브러리로 만들어졌습니다. 감사합니다!
            </p>
            <table className="credits-table">
              <thead>
                <tr>
                  <th>라이브러리</th>
                  <th>용도</th>
                  <th>라이선스</th>
                </tr>
              </thead>
              <tbody>
                {CREDITS.map(([name, use, lic, url]) => (
                  <tr key={name}>
                    <td>
                      <a href={url} target="_blank" rel="noreferrer">{name}</a>
                    </td>
                    <td>{use}</td>
                    <td>{lic}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="prop-actions">
              <button onClick={() => setCreditsOpen(false)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
