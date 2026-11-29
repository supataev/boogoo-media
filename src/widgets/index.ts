import { signal } from '@preact/signals'
import { backend, user } from '../lib/backend'
import type { FrameWidget, RegistryRow, WidgetManifest } from './types'
import qotd from './qotd/manifest'
import mandelbrot from './mandelbrot/manifest'

/** Widgets whose code ships with the shell, plus defaults for frame widgets. Order = fallback order. */
export const builtin: WidgetManifest[] = [qotd, mandelbrot]

const CACHE_KEY = 'bg-widgets-v1'
const GENERIC_ICON = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'

/** Frame widgets may only load from this site or a boogoo.media subdomain (checked in the database too). */
export function isAllowedSrc(src: string) {
  if (/^\/apps\/[a-z0-9-]+\/$/.test(src)) return true
  try {
    const u = new URL(src)
    if (u.protocol === 'https:' && (u.hostname === 'boogoo.media' || u.hostname.endsWith('.boogoo.media'))) return true
    return import.meta.env.DEV && u.hostname === 'localhost'
  } catch { return false }
}

/** Combine the registry (what to show) with the code (how native widgets work). */
export function merge(rows: RegistryRow[]): WidgetManifest[] {
  const out: WidgetManifest[] = []
  for (const r of [...rows].sort((a, b) => a.position - b.position)) {
    const code = builtin.find((b) => b.id === r.id)
    const common = {
      id: r.id,
      title: r.title,
      subtitle: r.subtitle ?? code?.subtitle,
      iconPath: r.icon_path ?? code?.iconPath ?? GENERIC_ICON,
      colors: r.colors ?? code?.colors,
    }
    if (r.kind === 'native') {
      if (code?.kind === 'native') out.push({ ...code, ...common }) // unknown native ids need a shell update: skip
    } else if (r.src && isAllowedSrc(r.src)) {
      out.push({ ...common, kind: 'frame', src: r.src } as FrameWidget)
    }
  }
  return out
}

function cached(): WidgetManifest[] | null {
  try {
    const rows = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') as RegistryRow[] | null
    return rows?.length ? merge(rows) : null
  } catch { return null }
}

/** What the home screen shows. Starts from the last known list (works offline), then refreshes. */
export const widgets = signal<WidgetManifest[]>(cached() ?? builtin)

export async function refreshWidgets() {
  const rows = await backend.widgetRegistry().catch(() => null)
  if (!rows?.length) return
  localStorage.setItem(CACHE_KEY, JSON.stringify(rows))
  widgets.value = merge(rows)
}

export const findWidget = (id: string) => widgets.value.find((w) => w.id === id)

// Signing in can reveal beta widgets (min_role), so refresh when the user changes.
refreshWidgets()
let lastUser: string | null | undefined
user.subscribe((u) => {
  const id = u?.id ?? null
  if (lastUser !== undefined && id !== lastUser) refreshWidgets()
  lastUser = id
})
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshWidgets() })
