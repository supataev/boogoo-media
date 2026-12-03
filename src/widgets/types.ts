import type { ComponentType } from 'preact'
import type { Localized } from '../lib/i18n'

/**
 * Two kinds of widget:
 *  - native: a Preact component inside the shell (src/widgets/<id>/, listed in src/widgets/index.ts).
 *            Updates ship with the shell; users get the "new version · Reload" notice.
 *  - frame:  its own site (own repo, own Cloudflare Worker), e.g. https://mandelbrot.boogoo.media/,
 *            shown full screen with a Home button. Updates reach users the next time they open it.
 * Which widgets the home screen shows, in what order and to whom, comes from the `widgets` table
 * (see src/widgets/registry.ts); the manifests in code are the defaults and the offline fallback.
 */
type Base = {
  id: string                      // URL: /w/<id>
  title: Localized
  subtitle?: Localized
  iconPath: string                // SVG path data, 24x24 viewBox (drawn with currentColor; never markup)
  colors: [string, string]        // icon gradient
  /** Optional live card shown on the home screen above the app grid. */
  card?: () => Promise<{ default: ComponentType }>
  hidden?: boolean
  /** Built-in widgets: their version and change notes (frame widgets publish boogoo-widget.json instead). */
  version?: string
  changes?: WidgetChange[]
  /** What this widget may send and receive on the bus (from the registry; admin-approved). */
  events?: EventGrant
}
export type EventGrant = { emits: string[]; consumes: string[] }
export type WidgetChange = { version: string; date?: string; notes: Localized }
export type NativeWidget = Base & { kind: 'native'; load: () => Promise<{ default: ComponentType<{ subpath: string }> }> }
export type FrameWidget = Base & { kind: 'frame'; src: string }
export type WidgetManifest = NativeWidget | FrameWidget

/** One row of the `widgets` table. */
export type RegistryRow = {
  id: string
  kind: 'native' | 'frame'
  src: string | null
  title: Localized
  subtitle: Localized | null
  icon_path: string | null
  colors: [string, string]
  position: number
  events?: EventGrant
}
