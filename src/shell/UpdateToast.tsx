import { signal } from '@preact/signals'
import { registerSW } from 'virtual:pwa-register'
import { t } from '../lib/i18n'

const needRefresh = signal(false)
const update = registerSW({ onNeedRefresh: () => { needRefresh.value = true } })

/** When a new version is deployed, offer a reload instead of swapping code under the user's feet. */
export function UpdateToast() {
  if (!needRefresh.value) return null
  return (
    <div class="toast" role="status">
      <span>{t('updateReady')}</span>
      <button class="chip" onClick={() => update(true)}>{t('reload')}</button>
    </div>
  )
}
