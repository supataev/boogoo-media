import { lazy, Suspense } from 'preact/compat'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { connectFrame, widgetUrl } from '../lib/bridge'
import { clearBadge } from '../lib/bus'
import { infos, markSeen } from '../widgets/updates'
import { track } from '../lib/track'
import { loc, t } from '../lib/i18n'
import { navigate } from '../lib/router'
import type { FrameWidget, NativeWidget } from '../widgets/types'
import { TopBar } from './TopBar'

const cache = new Map<string, ReturnType<typeof lazy>>()

export function NativeHost({ w, subpath }: { w: NativeWidget; subpath: string }) {
  useEffect(() => { clearBadge(w.id); markSeen(w.id); track('app_viewed', {}, { app_id: w.id, app_version: infos.value[w.id]?.version }) }, [w.id])
  const C = useMemo(() => { if (!cache.has(w.id)) cache.set(w.id, lazy(w.load)); return cache.get(w.id)! }, [w.id]) as any
  return (
    <div class="screen">
      <TopBar back title={loc(w.title)} />
      <main class="content">
        <Suspense fallback={<div class="poll skeleton tall" />}><C subpath={subpath} /></Suspense>
      </main>
    </div>
  )
}

/**
 * A full-screen iframe for self-contained apps, plus a small draggable Home button:
 * a home-screen app has no browser back button, and the framed page doesn't know about the shell.
 */
export function FrameHost({ w, subpath = '' }: { w: FrameWidget; subpath?: string }) {
  // The language goes in the address once; later changes travel over the bridge (no reload, no lost state).
  // Path and parameters sent by another widget (bus.open) are passed on: /w/<id>/<path>?p.key=…&from=…
  const src = useMemo(() => {
    const extra = new URLSearchParams()
    new URLSearchParams(location.search).forEach((v, k) => { if (k.startsWith('p.') || k === 'from') extra.set(k, v) })
    const base = new URL(frameSrc(w.src), location.href)
    if (subpath) base.pathname = base.pathname.replace(/\/?$/, '/') + subpath.replace(/^\/+/, '')
    return widgetUrl(base.toString(), extra)
  }, [w.src, subpath])
  const frameRef = useRef<HTMLIFrameElement>(null)
  useEffect(() => connectFrame(frameRef.current!, src, w.id), [src, w.id])
  useEffect(() => { clearBadge(w.id); markSeen(w.id); track('app_viewed', {}, { app_id: w.id, app_version: infos.value[w.id]?.version }) }, [w.id])
  const saved = JSON.parse(localStorage.getItem('home-btn-pos') || 'null') as { x: number; y: number } | null
  const [pos, setPos] = useState(saved ?? { x: 0.5, y: 0 })
  const drag = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null)

  const onDown = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    drag.current = { dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2, sx: e.clientX, sy: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    const d = drag.current; if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8) return // a tap, not a drag
    d.moved = true
    setPos({ x: clamp((e.clientX - d.dx) / innerWidth), y: clamp((e.clientY - d.dy) / innerHeight) })
  }
  const onUp = () => {
    const d = drag.current; drag.current = null
    if (d?.moved) localStorage.setItem('home-btn-pos', JSON.stringify(pos))
    else navigate('/')
  }

  return (
    <div class="frame-screen">
      <iframe ref={frameRef} src={src} title={loc(w.title)} allow="fullscreen; accelerometer; gyroscope" />
      <button class="home-btn" aria-label={t('home')}
        style={{ left: `clamp(28px, ${pos.x * 100}%, 100% - 28px)`, top: `clamp(calc(28px + env(safe-area-inset-top)), ${pos.y * 100}%, calc(100% - 28px - env(safe-area-inset-bottom)))` }}
        onPointerDown={onDown as any} onPointerMove={onMove as any} onPointerUp={onUp} onPointerCancel={() => { drag.current = null }}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 3 2.5 11h2.8v9h5.2v-6h3v6h5.2v-9h2.8z"/></svg>
      </button>
    </div>
  )
}
const clamp = (v: number) => Math.min(1, Math.max(0, v))
// Vite's dev server needs the file name for a folder; Cloudflare serves '/dir/' itself.
const frameSrc = (src: string) => (import.meta.env.DEV && src.startsWith('/') && src.endsWith('/') ? src + 'index.html' : src)
