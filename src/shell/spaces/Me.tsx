import { useState } from 'preact/hooks'
import { backend, role, user } from '../../lib/backend'
import { lang, LANG_NAMES, LANGS, setLang, t } from '../../lib/i18n'
import { Avatar } from '../Account'
import { openSignIn } from '../SignIn'
import { Glyph, Lockup } from '../../brand/Brand'

const ROLE_LABEL = { user: '', power: 'POWER', admin: 'ADMIN', owner: 'OWNER' } as const

/** Мен: your card. The front is you as others see you; flip it over for settings. */
export function Me() {
  const [flipped, setFlipped] = useState(false)
  const u = user.value

  return (
    <div class="space space-me">
      <header class="space-head"><h1>{t('spaceMe')}</h1></header>
      <main class="content">
        <div class={`card3d ${flipped ? 'flipped' : ''}`}>
          <section class="card-face card-front" aria-hidden={flipped} inert={flipped as any}>
            <div class="card-pattern" aria-hidden="true"><svg viewBox="0 0 96 96" width="220" height="220"><Glyph color="currentColor" /></svg></div>
            {u ? (
              <>
                <div class="me-avatar"><Avatar /></div>
                <h2 class="me-name">{u.name}</h2>
                <p class="muted small">{t('cityBishkek')}{ROLE_LABEL[role.value] && <span class="role-chip">{ROLE_LABEL[role.value]}</span>}</p>
                <dl class="me-stats">
                  <div><dt>{t('friends')}</dt><dd>0</dd></div>
                  <div><dt>{t('spaceTools')}</dt><dd>—</dd></div>
                </dl>
              </>
            ) : (
              <>
                <h2 class="me-name">{t('spaceMe')}</h2>
                <p class="muted">{t('signedOutMe')}</p>
                <button class="primary" onClick={openSignIn}>{t('signIn')}</button>
              </>
            )}
            <button class="flip-btn" onClick={() => setFlipped(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
              {t('settings')}
            </button>
          </section>

          <section class="card-face card-back" aria-hidden={!flipped} inert={(!flipped) as any}>
            <h2 class="me-name">{t('settings')}</h2>
            <div class="field">
              <span>{t('language')}</span>
              <div class="segmented" role="radiogroup" aria-label={t('language')}>
                {LANGS.map((l) => (
                  <button role="radio" aria-checked={lang.value === l} class={lang.value === l ? 'on' : ''} onClick={() => setLang(l)}>{LANG_NAMES[l]}</button>
                ))}
              </div>
            </div>
            {u && <button class="ghost danger" onClick={() => backend.signOut()}>{t('signOut')}</button>}
            {backend.mode === 'demo' && <p class="muted small">{t('demoMode')}</p>}
            <div class="me-brand"><Lockup size={22} /><p class="muted small">{t('version')} {__APP_VERSION__}</p></div>
            <button class="flip-btn" onClick={() => setFlipped(false)}>← {t('backToProfile')}</button>
          </section>
        </div>
      </main>
    </div>
  )
}
