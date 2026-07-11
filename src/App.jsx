import { useState } from 'react'
import ConvertTab from './components/ConvertTab'
import BatchTab from './components/BatchTab'
import EditorTab from './editor/EditorTab'
import './App.css'

const TABS = [
  { id: 'convert', label: '변환' },
  { id: 'batch', label: '배치' },
  { id: 'editor', label: '편집기' },
]

function App() {
  const [tab, setTab] = useState('convert')

  return (
    <div className="app">
      <header className="app-header">
        <h1>SVG Studio</h1>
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
      </header>
      <main className="app-main">
        {tab === 'convert' && <ConvertTab />}
        {tab === 'batch' && <BatchTab />}
        <div style={{ display: tab === 'editor' ? 'contents' : 'none' }}>
          <EditorTab />
        </div>
      </main>
    </div>
  )
}

export default App
