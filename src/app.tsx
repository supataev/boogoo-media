import { AdminSetup } from './AdminSetup'
import { useEffect } from 'preact/hooks'
import { authReady } from './lib/backend'
import { lang, t } from './lib/i18n'
import { navigate, path } from './lib/router'
import { findWidget } from './widgets'
import { BusToast } from './shell/BusToast'
import { Dial } from './shell/Dial'
import { FirstRun } from './shell/FirstRun'
import { SearchSheet } from './shell/Search'
import { Home } from './shell/spaces/Home'
import { Me } from './shell/spaces/Me'
import { Sky } from './shell/spaces/Sky'
import { Tools } from './shell/spaces/Tools'
import { SignInSheet } from './shell/SignIn'
import { UpdateToast } from './shell/UpdateToast'
import { FrameHost, NativeHost } from './shell/WidgetHost'

export function App() {
  if(path.value==='/setup-admin')return <AdminSetup />
  void lang.value // re-render everything when the language changes
  return (
    <>
      <Route p={path.value} />
      {!isFrame(path.value) && <Dial />}
      <SearchSheet />
      <SignInSheet />
      <UpdateToast />
      <BusToast />
      <FirstRun />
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
    if (w?.kind === 'frame') return <FrameHost key={w.id} w={w} subpath={m[2]} />
  }
  if (p === '/tools') return <Tools />
  if (p === '/sky') return <Sky />
  if (p === '/me') return <Me />
  return <Home />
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

/** Frame widgets are full screen with their own Home button, so the dial stays out of the way. */
function isFrame(p: string) {
  const m = p.match(/^\/w\/([a-z0-9-]+)/)
  return !!m && findWidget(m[1])?.kind === 'frame'
}
