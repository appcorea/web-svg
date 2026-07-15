import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { detectLang, setModuleLang, translate, STORAGE_KEY } from './i18n-core'

export { LANGS, translate, tr, getLang } from './i18n-core'

const LangCtx = createContext({ lang: 'ko', setLang: () => {}, t: (s) => s })

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(detectLang)
  setModuleLang(lang)

  // 첫 로드에도 <html lang> 이 실제 언어와 맞도록 (접근성·검색엔진)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next) => {
    setModuleLang(next)
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo(
    () => ({ lang, setLang, t: (s, vars) => translate(lang, s, vars) }),
    [lang, setLang]
  )
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

export const useT = () => useContext(LangCtx)
