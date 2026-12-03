import { user } from '../lib/backend'
import { t } from '../lib/i18n'
import { goBack } from '../lib/router'
import { navigate } from '../lib/router'
import { Avatar } from './Account'
import { Wordmark } from '../brand/Brand'
import { openSignIn } from './SignIn'

export function TopBar({ title, back }: { title?: string; back?: boolean }) {
  return (
    <header class="topbar">
      {back
        ? <button class="icon-btn back" aria-label={t('back')} onClick={() => goBack()}>‹</button>
        : <Wordmark height={24} />}
      {title && <span class="topbar-title">{title}</span>}
      <span class="spacer" />
      {user.value
        ? <button class="icon-btn avatar-btn" aria-label={t('account')} onClick={() => navigate('/me')}><Avatar /></button>
        : <>
            <button class="chip" onClick={openSignIn}>{t('signIn')}</button>
          </>}
    </header>
  )
}
