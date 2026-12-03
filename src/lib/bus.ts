// The BooGoo bus: how widgets inform the shell and work with each other (docs/widget-contract.md).
// Widgets never talk directly; everything goes through here, so the shell can stamp who sent what,
// apply the admin-approved permissions from the widgets table, and later store events in the
// person's activity log. Built-in widgets call this in code; frame widgets reach it via bridge.ts.
import { signal } from '@preact/signals'
import { findWidget } from '../widgets'
import type { Localized } from './i18n'
import { navigate } from './router'

export type BusEvent = { event: string; data: unknown; from: string; at: number }
type Handler = (e: BusEvent) => void

const EVENT_NAME = /^[a-z0-9-]+\.[a-z0-9.-]+$/
const MAX_DATA = 8 * 1024
const listeners = new Set<{ pattern: string; handler: Handler; widget: string | null }>()

/** Recent events this session (newest last), for debugging and the future activity log. */
export const recent = signal<BusEvent[]>([])
/** Tile badges set by widgets (persisted), e.g. { qotd: 1 }. */
export const badges = signal<Record<string, number>>(JSON.parse(localStorage.getItem('bg-badges') || '{}'))
/** A short message a widget asked to show while the person is elsewhere in BooGoo. */
export const toast = signal<{ from: string; text: Localized } | null>(null)

const matches = (pattern: string, event: string) =>
  pattern === event || (pattern.endsWith('.*') && event.startsWith(pattern.slice(0, -1)))

/** May widget `id` receive `event`? Built-in shell listeners (widget null) always may. */
function mayConsume(widget: string | null, event: string) {
  if (widget === null) return true
  return (findWidget(widget)?.events?.consumes ?? []).some((p) => matches(p, event))
}

export type BusResult = { ok: true } | { ok: false; error: string }

export const bus = {
  /** Publish an event as widget `from`. It must start with that widget's id and be approved in the registry. */
  emit(from: string, event: string, data: unknown = {}): BusResult {
    if (!EVENT_NAME.test(event)) return { ok: false, error: 'bad-event-name' }
    if (!event.startsWith(from + '.')) return { ok: false, error: 'not-your-event' }
    const w = findWidget(from)
    if (!w) return { ok: false, error: 'unknown-widget' }
    if (!(w.events?.emits ?? []).includes(event)) return { ok: false, error: 'not-approved' }
    let json: string
    try { json = JSON.stringify(data ?? {}) } catch { return { ok: false, error: 'not-json' } }
    if (json.length > MAX_DATA) return { ok: false, error: 'too-large' }
    const e: BusEvent = { event, data: JSON.parse(json), from, at: Date.now() }
    recent.value = [...recent.value.slice(-49), e]
    for (const l of listeners) if (l.widget !== from && matches(l.pattern, event) && mayConsume(l.widget, event)) {
      try { l.handler(e) } catch (err) { console.error('bus listener failed', err) }
    }
    return { ok: true }
  },

  /** Listen as widget `widget` (null = the shell itself). Returns an unsubscribe function. */
  on(widget: string | null, pattern: string, handler: Handler) {
    const l = { pattern, handler, widget }
    listeners.add(l)
    return () => { listeners.delete(l) }
  },

  /** Open another widget, optionally with a path and parameters (they arrive as ?p.<key>=). */
  open(from: string, target: string, path = '', params: Record<string, string> = {}): BusResult {
    const w = findWidget(target)
    if (!w) return { ok: false, error: 'unknown-widget' }
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(params).slice(0, 20)) if (/^[a-z0-9_-]{1,40}$/i.test(k)) q.set('p.' + k, String(v).slice(0, 500))
    q.set('from', from)
    const clean = path.replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+/, '').slice(0, 200)
    navigate(`/w/${target}${clean ? '/' + clean : ''}?${q}`)
    return { ok: true }
  },

  /** Set this widget's tile badge (0 clears it) and optionally show a short message. */
  notify(from: string, opts: { badge?: number; text?: Localized }): BusResult {
    if (!findWidget(from)) return { ok: false, error: 'unknown-widget' }
    if (opts.badge !== undefined) {
      const n = Math.max(0, Math.min(99, Math.floor(Number(opts.badge) || 0)))
      const next = { ...badges.value }
      if (n) next[from] = n; else delete next[from]
      badges.value = next
      localStorage.setItem('bg-badges', JSON.stringify(next))
    }
    if (opts.text && typeof opts.text.ru === 'string') {
      const clip = (s?: string) => (s ? s.slice(0, 140) : undefined)
      toast.value = { from, text: { ru: clip(opts.text.ru)!, ky: clip(opts.text.ky), en: clip(opts.text.en) } }
    }
    return { ok: true }
  },
}

/** Opening a widget clears its badge. */
export function clearBadge(id: string) {
  if (!(id in badges.value)) return
  const next = { ...badges.value }; delete next[id]
  badges.value = next
  localStorage.setItem('bg-badges', JSON.stringify(next))
}
