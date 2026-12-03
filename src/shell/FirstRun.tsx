import { useState } from 'preact/hooks'
import { lang, LANG_NAMES, LANGS, langChosen, setLang, type Lang } from '../lib/i18n'
import { Lockup } from '../brand/Brand'

const HELLO: Record<Lang, string> = { ky: 'Кош келиңиз!', ru: 'Добро пожаловать!', en: 'Welcome!' }
const CONTINUE: Record<Lang, string> = { ky: 'Улантуу', ru: 'Продолжить', en: 'Continue' }

/** First launch: choose the language, written in all three so nobody is lost before step one. */
export function FirstRun() {
  const [pick, setPick] = useState<Lang>(lang.value)
  if (langChosen.value) return null
  return (
    <div class="first-run" role="dialog" aria-modal="true" aria-label="Тил · Язык · Language">
      <div class="first-run-mark"><Lockup size={30} stacked /></div>
      <h1>{HELLO[pick]}</h1>
      <p class="muted">Кош келиңиз · Добро пожаловать · Welcome</p>
      <div class="lang-options" role="radiogroup">
        {LANGS.map((l) => (
          <button role="radio" aria-checked={pick === l} class={`lang-option ${pick === l ? 'on' : ''}`} lang={l} onClick={() => setPick(l)}>
            <b>{LANG_NAMES[l]}</b>
            <span class="radio" aria-hidden="true" />
          </button>
        ))}
      </div>
      <button class="primary" lang={pick} onClick={() => setLang(pick)}>{CONTINUE[pick]}</button>
    </div>
  )
}
