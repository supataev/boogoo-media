// The one analytics helper (CLAUDE.md rule 6). Event names and base properties follow
// docs/handoff/PRD.md "Analytics events". Pseudonymous: a random anon_id per browser, the server adds
// user_id from the sign-in. Never put names, emails, answers or birth dates in props.
import { effect } from '@preact/signals'
import { backend, user } from './backend'
import { lang } from './i18n'

export type EventName =
  | 'session_started' | 'share_link_opened' | 'app_viewed' | 'app_started' | 'app_progress' | 'app_completed'
  | 'app_abandoned' | 'result_viewed' | 'share_clicked' | 'share_completed' | 'signup_started' | 'signup_completed'
  | 'locale_changed' | 'pwa_install_prompted' | 'pwa_installed' | 'notification_opt_in' | 'error'

/** Events a widget may send through the bridge (boogoo:track); the shell adds app_id itself. */
export const WIDGET_EVENTS: ReadonlySet<string> = new Set(['app_progress', 'app_completed', 'app_abandoned', 'result_viewed', 'share_clicked', 'share_completed', 'error'])

const SESSION_IDLE_MS = 30 * 60 * 1000
const FLUSH_MS = 5000
const uuid = () => crypto.randomUUID()

function anonId() {
  let id = localStorage.getItem('bg-anon')
  if (!id) { id = uuid(); localStorage.setItem('bg-anon', id) }
  return id
}

const deviceClass = (): 'low' | 'mid' | 'high' => {
  const mem = (navigator as any).deviceMemory as number | undefined, cores = navigator.hardwareConcurrency || 4
  if ((mem !== undefined && mem <= 2) || cores <= 2) return 'low'
  if ((mem === undefined || mem >= 6) && cores >= 6) return 'high'
  return 'mid'
}
const isPwa = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true

/** Where this visit came from: a shared link, a widget link, the installed app, or straight in. */
function source(): string {
  const q = new URLSearchParams(location.search)
  if (q.get('ref')) return 'share'
  if (isPwa()) return 'home_screen'
  if (document.referrer && !document.referrer.startsWith(location.origin)) return 'link'
  return 'direct'
}

let session = JSON.parse(localStorage.getItem('bg-session') || 'null') as { id: string; last: number } | null
let queue: object[] = []
let timer: ReturnType<typeof setTimeout> | undefined
const base = { anon_id: anonId(), device_class: deviceClass(), shell_version: __APP_VERSION__ }

function touchSession() {
  const now = Date.now()
  if (!session || now - session.last > SESSION_IDLE_MS) {
    session = { id: uuid(), last: now }
    localStorage.setItem('bg-session', JSON.stringify(session))
    enqueue('session_started', { entry_path: location.pathname, referrer: document.referrer && !document.referrer.startsWith(location.origin) ? new URL(document.referrer).origin : '', source: source() })
  }
  session.last = now
  localStorage.setItem('bg-session', JSON.stringify(session))
}

const clean = (props: Record<string, unknown>) => {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(props).slice(0, 20)) {
    if (v === undefined) continue
    out[k.slice(0, 40)] = typeof v === 'string' ? v.slice(0, 200) : v
  }
  return out
}

function enqueue(name: EventName, props: Record<string, unknown> = {}, ctx: { app_id?: string; app_version?: string } = {}) {
  queue.push({
    ...base, ...ctx, name, session_id: session!.id, locale: lang.value, pwa: isPwa(),
    ref_id: new URLSearchParams(location.search).get('ref')?.slice(0, 64) || undefined,
    client_at: new Date().toISOString(), props: clean(props),
  })
  if (queue.length >= 20) flush()
  else if (!timer) timer = setTimeout(() => flush(), FLUSH_MS)
}

export function flush(keepalive = false) {
  clearTimeout(timer); timer = undefined
  if (!queue.length) return
  const rows = queue; queue = []
  backend.recordEvents(rows, { keepalive }).catch(() => {})
}

/** Record one event. Cheap and safe to call anywhere; never throws. */
export function track(name: EventName, props: Record<string, unknown> = {}, ctx: { app_id?: string; app_version?: string } = {}) {
  try { touchSession(); enqueue(name, props, ctx) } catch { /* analytics never breaks the app */ }
}

// ---- automatic events ----
touchSession()
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); else touchSession() })
addEventListener('pagehide', () => flush(true))
let lastLang = lang.value
effect(() => { const l = lang.value; if (l !== lastLang) { track('locale_changed', { from: lastLang, to: l }); lastLang = l } })
addEventListener('appinstalled', () => track('pwa_installed', { platform: 'android' }))
if (isPwa() && !localStorage.getItem('bg-pwa-seen')) { localStorage.setItem('bg-pwa-seen', '1'); track('pwa_installed', { platform: /iPhone|iPad/.test(navigator.userAgent) ? 'ios' : 'other' }) }
let errors = 0
const onError = (message: string, code: string) => { if (errors++ < 5) track('error', { code, message: message.slice(0, 200) }) }
addEventListener('error', (e) => onError(String(e.message || 'error'), 'js'))
addEventListener('unhandledrejection', (e) => onError(String((e.reason as Error)?.message ?? e.reason), 'promise'))

// Sign-in: started when a method is picked (remembered across the redirect), completed when a user appears.
export function startSignup(method: 'google' | 'email' | 'apple', trigger = 'prompt') {
  sessionStorage.setItem('bg-signup', JSON.stringify({ method, trigger }))
  track('signup_started', { method, trigger })
}
user.subscribe((u) => {
  const pending = sessionStorage.getItem('bg-signup')
  if (!u || !pending) return
  sessionStorage.removeItem('bg-signup')
  const p = JSON.parse(pending) as { method: string; trigger: string }
  track('signup_completed', { method: p.method, trigger: p.trigger })
})
