import { signal } from '@preact/signals'
import { useState } from 'preact/hooks'
import { backend } from '../lib/backend'
import { t } from '../lib/i18n'
import { Sheet } from './Sheet'
import { startSignup } from '../lib/track'

const open = signal(false)
export const openSignIn = () => { open.value = true }
const close = () => { open.value = false }

const APPLE_READY = import.meta.env.VITE_APPLE_SIGN_IN === 'on'
// Email codes need custom SMTP in Supabase (to put {{ .Token }} in the template). Until then the
// built-in mailer sends a link, which on iPhone opens Safari instead of the home-screen app.
const EMAIL_READY = () => backend.mode === 'demo' || import.meta.env.VITE_EMAIL_CODES === 'on'

export function SignInSheet() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'start' | 'code'>('start')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [demoCode, setDemoCode] = useState<string | null>(null)

  if (!open.value) return null

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setErr(null)
    try { await fn() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const done = () => { close(); setStep('start'); setCode(''); setDemoCode(null) }

  return (
    <Sheet title={t('signInTitle')} onClose={close}>
      <p class="muted">{t('signInWhy')}</p>

      {step === 'start' ? (
        <>
          <button class="provider google" disabled={busy}
            onClick={() => run(async () => { startSignup('google'); await backend.signInWithGoogle(); if (backend.mode === 'demo') done() })}>
            <GoogleMark /> {t('withGoogle')}
          </button>
          <button class="provider apple" disabled={busy || !APPLE_READY}
            onClick={() => run(() => backend.signInWithApple())}>
            <AppleMark /> {t('withApple')} {!APPLE_READY && <span class="pill">{t('soon')}</span>}
          </button>

          {EMAIL_READY() && <>
          <div class="divider"><span>{t('or')}</span></div>

          <form onSubmit={(e) => { e.preventDefault(); run(async () => {
            startSignup('email'); const r = await backend.sendEmailCode(email.trim()); setDemoCode(r.demoCode ?? null); setStep('code')
          }) }}>
            <label class="field">
              <span>{t('email')}</span>
              <input type="email" required autocomplete="email" inputMode="email" value={email}
                onInput={(e) => setEmail(e.currentTarget.value)} placeholder="name@example.com" />
            </label>
            <button class="primary" disabled={busy}>{t('sendCode')}</button>
          </form>
          </>}
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); run(async () => { await backend.verifyEmailCode(email.trim(), code); done() }) }}>
          <p>{t('codeSent')} <b>{email}</b></p>
          {demoCode && <p class="demo-note">{t('demoCode')} <b>{demoCode}</b></p>}
          <label class="field">
            <span>{t('code')}</span>
            <input class="code-input" required inputMode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
              value={code} onInput={(e) => setCode(e.currentTarget.value.replace(/\D/g, ''))} placeholder="123456" />
          </label>
          <button class="primary" disabled={busy || code.length !== 6}>{t('verify')}</button>
          <button type="button" class="ghost" onClick={() => { setStep('start'); setCode('') }}>{t('otherEmail')}</button>
        </form>
      )}
      {err && <p class="error small" role="alert">{t('error')}: {err}</p>}
      {backend.mode === 'demo' && <p class="muted small">{t('demoMode')}</p>}
    </Sheet>
  )
}

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"/>
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z"/>
    <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"/>
    <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"/>
  </svg>
)
const AppleMark = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9a4.8 4.8 0 0 0-3.8-2c-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.3-.9a5 5 0 0 0-4.2 2.6c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.3.8 1.4 0 2.3-1.3 3.1-2.5a11 11 0 0 0 1.4-2.9 4.4 4.4 0 0 1-2.6-4.1ZM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5Z"/>
  </svg>
)
