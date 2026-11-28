import type { ComponentType } from 'preact'
import type { Localized } from '../lib/i18n'

/**
 * A widget is one folder in src/widgets/ with a manifest, listed in src/widgets/index.ts.
 *  - native: a Preact component loaded on demand, runs inside the shell (gets user, backend, i18n by import).
 *  - frame:  a separate static page (public/apps/<id>/) shown full screen in an iframe with a home button.
 */
type Base = {
  id: string                      // URL: /w/<id>
  title: Localized
  subtitle?: Localized
  icon: string                    // inline SVG markup (24x24 viewBox, currentColor)
  colors: [string, string]        // icon gradient
  /** Optional live card shown on the home screen above the app grid. */
  card?: () => Promise<{ default: ComponentType }>
  hidden?: boolean                // registered but not on the launcher (work in progress)
}
export type NativeWidget = Base & { kind: 'native'; load: () => Promise<{ default: ComponentType<{ subpath: string }> }> }
export type FrameWidget = Base & { kind: 'frame'; src: string }
export type WidgetManifest = NativeWidget | FrameWidget
