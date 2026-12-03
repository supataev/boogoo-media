import { badges } from '../../lib/bus'
import { loc, t } from '../../lib/i18n'
import { updates } from '../../widgets/updates'
import { navigate } from '../../lib/router'
import { widgets } from '../../widgets'
import type { WidgetManifest } from '../../widgets/types'

/** A widget as a tile on the kerege (the yurt's lattice wall). */
export function WidgetTile({ w }: { w: WidgetManifest }) {
  return (
    <a class="tile" href={`/w/${w.id}`} onClick={(e) => { e.preventDefault(); navigate(`/w/${w.id}`) }}
      style={{ '--c0': w.colors[0], '--c1': w.colors[1] } as any}>
      <span class="tile-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={w.iconPath} fill="currentColor" /></svg>
        {badges.value[w.id] ? <span class="tile-badge">{badges.value[w.id]}</span>
          : updates.value.some((u) => u.id === w.id) && <span class="tile-new">{t('newMark')}</span>}
      </span>
      <span class="tile-text">
        <b>{loc(w.title)}</b>
        {w.subtitle && <small>{loc(w.subtitle)}</small>}
      </span>
    </a>
  )
}

/** Куралдар: every widget the registry shows this person. */
export function Tools() {
  const list = widgets.value.filter((w) => !w.hidden)
  return (
    <div class="space">
      <header class="space-head"><h1>{t('spaceTools')}</h1></header>
      <main class="content">
        <ul class="kerege">
          {list.map((w) => <li key={w.id}><WidgetTile w={w} /></li>)}
        </ul>
      </main>
    </div>
  )
}
