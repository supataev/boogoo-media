import { user } from '../lib/backend'
import { t } from '../lib/i18n'
import { goBack } from '../lib/router'
import { Avatar, openAccount } from './Account'
import { openSignIn } from './SignIn'

export function TopBar({ title, back }: { title?: string; back?: boolean }) {
  return (
    <header class="topbar">
      {back
        ? <button class="icon-btn back" aria-label={t('back')} onClick={() => goBack()}>‹</button>
        : <span class="wordmark" aria-label="BooGoo">boo<b>goo</b></span>}
      {title && <span class="topbar-title">{title}</span>}
      <span class="spacer" />
      {user.value
        ? <button class="icon-btn avatar-btn" aria-label={t('account')} onClick={openAccount}><Avatar /></button>
        : <>
            <button class="icon-btn" aria-label={t('language')} onClick={openAccount}>⚙︎</button>
            <button class="chip" onClick={openSignIn}>{t('signIn')}</button>
          </>}
    </header>
  )
}
