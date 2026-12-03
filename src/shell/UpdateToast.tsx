import { signal } from '@preact/signals'
import { registerSW } from 'virtual:pwa-register'
import { t } from '../lib/i18n'

const needRefresh = signal(false)
const CHECK_EVERY_MS = 30 * 60 * 1000
const MIN_GAP_MS = 60 * 1000

/**
 * A home-screen app can stay alive in the background for days, and a single-page app never
 * reloads, so the browser would rarely look for a new service worker on its own. We ask it to:
 * whenever the app comes back to the foreground, and every 30 minutes while it is open.
 * A new version waits until the person taps "Reload" (never swapped under their feet).
 */
const update = registerSW({
  onNeedRefresh: () => { needRefresh.value = true },
  onRegisteredSW(swUrl, reg) {
    if (!reg) return
    let last = Date.now()
    const check = async () => {
      if (Date.now() - last < MIN_GAP_MS || !navigator.onLine || reg.installing) return
      last = Date.now()
      // Bypass every cache so a fresh deploy is seen right away.
      const res = await fetch(swUrl, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } }).catch(() => null)
      if (res?.ok) await reg.update().catch(() => {})
    }
    setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    addEventListener('online', check)
    // Release checks call this on the live site to see the update notice without waiting.
    ;(window as any).__bgCheckForUpdate = () => { last = 0; return check() }
  },
})

export function UpdateToast() {
  if (!needRefresh.value) return null
  return (
    <div class="toast" role="status">
      <span>{t('updateReady')}</span>
      <button class="chip" onClick={() => update(true)}>{t('reload')}</button>
      <button class="icon-btn" aria-label={t('later')} onClick={() => { needRefresh.value = false }}>✕</button>
    </div>
  )
}
