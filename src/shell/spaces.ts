import { signal } from '@preact/signals'
import type { Key } from '../lib/i18n'

/**
 * The shell's top-level places. The tunduk dial shows them in this order on a half circle,
 * left to right. New places (forum, messages, city) are added here, nowhere else.
 */
export type Space = {
  id: string
  label: Key
  path?: string          // a place you go to
  action?: 'search'      // or something that opens on top
  icon: string           // SVG path data, 24x24, stroke-drawn
}

export const SPACES: Space[] = [
  { id: 'home', label: 'spaceHome', path: '/', icon: 'M3 11 12 4l9 7M5.5 9.5V20h13V9.5M10 20v-5h4v5' },
  { id: 'tools', label: 'spaceTools', path: '/tools', icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  { id: 'search', label: 'spaceSearch', action: 'search', icon: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20' },
  { id: 'sky', label: 'spaceSky', path: '/sky', icon: 'M12 3.5l1.6 4.9h5.1l-4.1 3 1.6 4.9-4.2-3-4.2 3 1.6-4.9-4.1-3h5.1zM4 20h.01M20 19h.01M18 4h.01' },
  { id: 'me', label: 'spaceMe', path: '/me', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5' },
]

export const searchOpen = signal(false)

/** Which space a path belongs to (widgets count as Tools). */
export function spaceFor(path: string): Space {
  if (path.startsWith('/w/')) return SPACES[1]
  return SPACES.find((s) => s.path === path) ?? SPACES[0]
}
