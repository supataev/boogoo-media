import { signal } from '@preact/signals'
import { t } from '../lib/i18n'
import { track } from '../lib/track'

type BIP = Event & { prompt: () => Promise<void> }

export const isStandalone =
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches ||
  (navigator as any).standalone === true
const ua = navigator.userAgent
const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
const isIOSSafari = isIOS && !/CriOS|FxiOS|EdgiOS/.test(ua)

const deferred = signal<BIP | null>(null)
const dismissed = signal(localStorage.getItem('install-dismissed') === '1')
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred.value = e as BIP })

/** "Add to home screen" card: Android gets the real prompt, iOS Safari gets the Share-menu steps. Never shown once installed. */
let prompted = false

export function InstallHint() {
  if (isStandalone || dismissed.value) return null
  if (!deferred.value && !isIOSSafari) return null
  const dismiss = () => { dismissed.value = true; localStorage.setItem('install-dismissed', '1') }
  if (!prompted) { prompted = true; track('pwa_install_prompted', { platform: isIOSSafari ? 'ios' : 'android' }) }
  return (
    <aside class="install">
      <img src="/icons/icon-192.png" alt="" width="44" height="44" />
      <div>
        <b>{t('installTitle')}</b>
        <p class="small">{isIOSSafari ? t('installIos') : t('installAndroid')}</p>
        <div class="row">
          {deferred.value && <button class="primary small-btn" onClick={async () => { await deferred.value!.prompt(); deferred.value = null }}>{t('install')}</button>}
          <button class="ghost small-btn" onClick={dismiss}>{t('later')}</button>
        </div>
      </div>
    </aside>
  )
}
