// Widgets announce their changes: frame widgets publish /boogoo-widget.json on their own site,
// built-in widgets keep version + changes in their manifest.ts (docs/widget-contract.md, section 1).
// The shell remembers which version each person last saw and shows what's new since then.
import { computed, effect, signal } from '@preact/signals'
import type { Localized } from '../lib/i18n'
import { widgets } from './index'
import type { WidgetChange } from './types'

export type WidgetInfo = { id: string; version: string; bridge?: number; langs?: string[]; emits?: string[]; consumes?: string[]; changes: WidgetChange[] }

const SEEN_KEY = 'bg-seen-versions', INFO_KEY = 'bg-widget-info'
const load = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') ?? d } catch { return d } }

/** Latest known manifest per widget (cached for offline). */
export const infos = signal<Record<string, WidgetInfo>>(load(INFO_KEY, {}))
/** Version of each widget this person last saw. */
const seen = signal<Record<string, string>>(load(SEEN_KEY, {}))

const isLocalized = (v: any): v is Localized => v && typeof v === 'object' && typeof v.ru === 'string'
function sanitize(id: string, raw: any): WidgetInfo | null {
  if (!raw || typeof raw !== 'object' || typeof raw.version !== 'string') return null
  const changes = Array.isArray(raw.changes) ? raw.changes.slice(0, 10)
    .filter((c: any) => c && typeof c.version === 'string' && isLocalized(c.notes))
    .map((c: any) => ({ version: c.version.slice(0, 40), date: typeof c.date === 'string' ? c.date.slice(0, 10) : undefined,
      notes: { ru: c.notes.ru.slice(0, 300), ky: c.notes.ky?.slice?.(0, 300), en: c.notes.en?.slice?.(0, 300) } })) : []
  const list = (v: any) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 50) : undefined)
  return { id, version: raw.version.slice(0, 40), bridge: Number(raw.bridge) || undefined, langs: list(raw.langs), emits: list(raw.emits), consumes: list(raw.consumes), changes }
}

// A widget without a manifest yet makes the browser log an error on every request, so after a miss
// we wait a day before asking that widget again.
const MISS_KEY = 'bg-manifest-miss', DAY = 24 * 3600e3
const misses: Record<string, number> = load(MISS_KEY, {})
const noteMiss = (id: string, missed: boolean) => {
  if (missed) misses[id] = Date.now(); else delete misses[id]
  localStorage.setItem(MISS_KEY, JSON.stringify(misses))
}

async function fetchManifest(src: string, id: string): Promise<WidgetInfo | null> {
  if (misses[id] && Date.now() - misses[id] < DAY) return null
  const info = await fetchManifestNow(src, id)
  noteMiss(id, !info)
  return info
}

async function fetchManifestNow(src: string, id: string): Promise<WidgetInfo | null> {
  try {
    const url = new URL('/boogoo-widget.json', new URL(src, location.href))
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000)
    const res = await fetch(url, { signal: ctl.signal, cache: 'no-cache', credentials: 'omit' })
    clearTimeout(t)
    return res.ok ? sanitize(id, await res.json()) : null
  } catch { return null }
}

/** Refresh every widget's manifest: built-in ones from code, frame ones from their site. */
export async function refreshInfos() {
  const next: Record<string, WidgetInfo> = { ...infos.value }
  await Promise.all(widgets.value.map(async (w) => {
    const info = w.kind === 'frame'
      ? await fetchManifest(w.src, w.id)
      : w.version ? { id: w.id, version: w.version, changes: w.changes ?? [] } : null
    if (info) next[w.id] = info
  }))
  infos.value = next
  localStorage.setItem(INFO_KEY, JSON.stringify(next))
  // First time we learn about a widget: treat its current version as seen (no "new" noise for newcomers).
  const s = { ...seen.value }; let changed = false
  for (const [id, info] of Object.entries(next)) if (!(id in s)) { s[id] = info.version; changed = true }
  if (changed) { seen.value = s; localStorage.setItem(SEEN_KEY, JSON.stringify(s)) }
}

/** The person opened the widget (or dismissed its news): its current version counts as seen. */
export function markSeen(id: string) {
  const v = infos.value[id]?.version
  if (!v || seen.value[id] === v) return
  seen.value = { ...seen.value, [id]: v }
  localStorage.setItem(SEEN_KEY, JSON.stringify(seen.value))
}

/** Widgets with a version this person hasn't seen, with the change notes since then. */
export const updates = computed(() => {
  const ids = new Set(widgets.value.map((w) => w.id))
  return Object.values(infos.value)
    .filter((i) => ids.has(i.id) && seen.value[i.id] && seen.value[i.id] !== i.version)
    .map((i) => {
      const last = seen.value[i.id]
      const idx = i.changes.findIndex((c) => c.version === last)
      return { id: i.id, version: i.version, notes: (idx === -1 ? i.changes.slice(0, 1) : i.changes.slice(0, idx)) }
    })
})

// Keep manifests fresh whenever the widget list changes (start, sign-in, back to the foreground).
let timer: ReturnType<typeof setTimeout> | undefined
effect(() => { void widgets.value; clearTimeout(timer); timer = setTimeout(refreshInfos, 300) })
