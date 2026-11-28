import { useEffect } from 'preact/hooks'
import { authReady } from './lib/backend'
import { lang, t } from './lib/i18n'
import { navigate, path } from './lib/router'
import { findWidget } from './widgets'
import { AccountSheet } from './shell/Account'
import { Launcher } from './shell/Launcher'
import { SignInSheet } from './shell/SignIn'
import { UpdateToast } from './shell/UpdateToast'
import { FrameHost, NativeHost } from './shell/WidgetHost'

export function App() {
  void lang.value // re-render everything when the language changes
  return (
    <>
      <Route p={path.value} />
      <SignInSheet />
      <AccountSheet />
      <UpdateToast />
    </>
  )
}

function Route({ p }: { p: string }) {
  if (p === '/auth/callback') return <AuthCallback />
  if (p === '/mandelbrot' || p === '/mandelbrot/') { navigate('/w/mandelbrot', true); return null }
  const m = p.match(/^\/w\/([a-z0-9-]+)\/?(.*)$/)
  if (m) {
    const w = findWidget(m[1])
    if (w?.kind === 'native') return <NativeHost key={w.id} w={w} subpath={m[2]} />
    if (w?.kind === 'frame') return <FrameHost key={w.id} w={w} />
  }
  return <Launcher />
}

/** Supabase exchanges ?code=… for a session on load (PKCE); we only wait, then go back where sign-in started. */
function AuthCallback() {
  useEffect(() => {
    if (!authReady.value) return
    const next = new URLSearchParams(location.search).get('next')
    navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/', true)
  }, [authReady.value])
  const err = new URLSearchParams(location.search).get('error_description')
  return <div class="screen center"><p class={err ? 'error' : 'muted'}>{err ? `${t('error')}: ${err}` : '…'}</p></div>
}
