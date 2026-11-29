import { signal } from '@preact/signals'
import { backend, user } from '../lib/backend'
import { lang, setLang, t } from '../lib/i18n'
import { Sheet } from './Sheet'

const open = signal(false)
export const openAccount = () => { open.value = true }

export function AccountSheet() {
  if (!open.value) return null
  const u = user.value
  return (
    <Sheet title={t('account')} onClose={() => { open.value = false }}>
      {u && (
        <div class="me">
          <Avatar />
          <div><b>{u.name}</b><div class="muted small">{u.email}</div></div>
        </div>
      )}
      <div class="field">
        <span>{t('language')}</span>
        <div class="segmented" role="radiogroup">
          {(['ru', 'en'] as const).map((l) => (
            <button role="radio" aria-checked={lang.value === l} class={lang.value === l ? 'on' : ''} onClick={() => setLang(l)}>
              {l === 'ru' ? 'Русский' : 'English'}
            </button>
          ))}
        </div>
      </div>
      {u && <button class="ghost danger" onClick={async () => { await backend.signOut(); open.value = false }}>{t('signOut')}</button>}
      {backend.mode === 'demo' && <p class="muted small">{t('demoMode')}</p>}
      <p class="muted small">{t('version')} {__APP_VERSION__}</p>
    </Sheet>
  )
}

export function Avatar() {
  const u = user.value
  if (!u) return null
  return u.avatarUrl
    ? <img class="avatar" src={u.avatarUrl} alt="" referrerpolicy="no-referrer" />
    : <span class="avatar" aria-hidden="true">{u.name.slice(0, 1).toUpperCase()}</span>
}
