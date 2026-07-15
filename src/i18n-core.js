import en from './locales/en.js'
import ja from './locales/ja.js'
import zh from './locales/zh.js'
import es from './locales/es.js'
import de from './locales/de.js'
import fr from './locales/fr.js'

// 키는 한국어 원문. 사전에 없으면 영어로, 영어에도 없으면 한국어로 폴백한다.
// 'ko|context' 형태의 키는 동음이의어 구분용이며 한국어에선 '|' 앞부분만 쓴다.
const DICTS = { ko: null, en, ja, zh, es, de, fr }

export const LANGS = [
  ['ko', '한국어'],
  ['en', 'English'],
  ['ja', '日本語'],
  ['zh', '简体中文'],
  ['es', 'Español'],
  ['de', 'Deutsch'],
  ['fr', 'Français'],
]

export const STORAGE_KEY = 'svgstudio-lang'

export function detectLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && DICTS[saved] !== undefined) return saved
  } catch {
    /* ignore */
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language || '' : '').toLowerCase()
  if (nav.startsWith('ko')) return 'ko'
  if (nav.startsWith('ja')) return 'ja'
  if (nav.startsWith('zh')) return 'zh'
  if (nav.startsWith('es')) return 'es'
  if (nav.startsWith('de')) return 'de'
  if (nav.startsWith('fr')) return 'fr'
  return 'en'
}

function fill(s, vars) {
  if (!vars) return s
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? m : String(vars[k])))
}

export function translate(lang, s, vars) {
  const dict = DICTS[lang]
  // 해당 언어 → 영어 → 한국어(키 자체) 순으로 폴백
  const hit = (dict && dict[s]) || (lang !== 'ko' && en[s]) || null
  const bar = s.indexOf('|')
  return fill(hit || (bar > 0 ? s.slice(0, bar) : s), vars)
}

// React 밖(model.js 등)에서 쓰는 모듈 수준 번역
let moduleLang = detectLang()
export const getLang = () => moduleLang
export const setModuleLang = (l) => {
  moduleLang = l
}
export const tr = (s, vars) => translate(moduleLang, s, vars)
