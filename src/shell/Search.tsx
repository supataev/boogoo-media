import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { backend, user } from '../lib/backend'
import { LANG_NAMES, LANGS, loc, setLang, t, type Localized } from '../lib/i18n'
import { navigate } from '../lib/router'
import { widgets } from '../widgets'
import { go } from './Dial'
import { openSignIn } from './SignIn'
import { SPACES, searchOpen } from './spaces'

type Item = { id: string; section: 'sectionSpaces' | 'sectionWidgets' | 'sectionActions'; label: string; words: string; run: () => void; icon?: string }

/** Kyrgyz and Russian spellings match each other: ң/н, ө/о, ү/у, ё/е; case and accents ignored. */
export const norm = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/ң/g, 'н').replace(/ө/g, 'о').replace(/ү/g, 'у').replace(/ё/g, 'е').trim()
const allLangs = (v: Localized) => [v.ky, v.ru, v.en].filter(Boolean).join(' ')

/** Pull-up search: reaches every place, widget and setting. Also the plain-list fallback for the dial. */
export function SearchSheet() {
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const open = searchOpen.value
  const close = () => { searchOpen.value = false; setQ('') }

  useEffect(() => {
    if (!open) return
    setTimeout(() => input.current?.focus(), 60)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  const items = useMemo<Item[]>(() => {
    const list: Item[] = []
    for (const s of SPACES) if (s.path) list.push({ id: 's-' + s.id, section: 'sectionSpaces', label: t(s.label), icon: s.icon, words: '', run: () => go(s) })
    for (const w of widgets.value) list.push({
      id: 'w-' + w.id, section: 'sectionWidgets', label: loc(w.title), icon: w.iconPath,
      words: allLangs(w.title) + ' ' + (w.subtitle ? allLangs(w.subtitle) : ''), run: () => navigate(`/w/${w.id}`),
    })
    for (const l of LANGS) list.push({ id: 'l-' + l, section: 'sectionActions', label: `${t('language')}: ${LANG_NAMES[l]}`, words: 'тил язык language ' + LANG_NAMES[l], run: () => setLang(l) })
    list.push(user.value
      ? { id: 'a-out', section: 'sectionActions', label: t('signOut'), words: 'чыгуу выйти sign out logout', run: () => backend.signOut() }
      : { id: 'a-in', section: 'sectionActions', label: t('signIn'), words: 'кирүү войти sign in login', run: () => openSignIn() })
    return list
  }, [widgets.value, user.value, open])

  if (!open) return null
  const nq = norm(q)
  const shown = nq ? items.filter((i) => norm(i.label + ' ' + i.words).includes(nq)) : items
  const sections = (['sectionSpaces', 'sectionWidgets', 'sectionActions'] as const).map((sec) => ({ sec, rows: shown.filter((i) => i.section === sec) })).filter((g) => g.rows.length)

  return (
    <div class="search-layer" role="dialog" aria-modal="true" aria-label={t('spaceSearch')}>
      <div class="search-scrim" onClick={close} />
      <div class="search-sheet">
        <div class="search-field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SPACES[2].icon} /></svg>
          <input ref={input} type="search" value={q} placeholder={t('searchPlaceholder')} aria-label={t('spaceSearch')}
            onInput={(e) => setQ(e.currentTarget.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && shown[0]) { close(); shown[0].run() } }} />
          <button class="icon-btn" aria-label={t('close')} onClick={close}>✕</button>
        </div>
        <div class="search-results">
          {sections.length === 0 && <p class="muted">{t('nothingFound')}</p>}
          {sections.map(({ sec, rows }) => (
            <section>
              <h3 class="section-title">{t(sec)}</h3>
              <ul>
                {rows.map((i) => (
                  <li><button class="search-row" onClick={() => { close(); i.run() }}>
                    {i.icon ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d={i.icon} /></svg> : <span class="search-dot" />}
                    <span>{i.label}</span>
                  </button></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
