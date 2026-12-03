import { lazy, Suspense } from 'preact/compat'
import type { ComponentType } from 'preact'
import { user } from '../../lib/backend'
import { fmtDate, t } from '../../lib/i18n'
import { widgets } from '../../widgets'
import type { WidgetManifest } from '../../widgets/types'
import { InstallHint } from '../InstallHint'
import { bishkekHour, phaseAt, SkyWindow } from '../SkyWindow'
import { WidgetTile } from './Tools'
import { Lockup } from '../../brand/Brand'
import { findWidget } from '../../widgets'
import { markSeen, updates } from '../../widgets/updates'
import { loc } from '../../lib/i18n'

const lazyCards = new Map<string, ComponentType>()
const cardFor = (id: string, load: NonNullable<WidgetManifest['card']>) => {
  if (!lazyCards.has(id)) lazyCards.set(id, lazy(load) as ComponentType)
  return lazyCards.get(id)!
}

/** Үй: inside the yurt. Sky through the tunduk, a greeting, today's cards, and widgets on the kerege wall. */
export function Home() {
  const list = widgets.value.filter((w) => !w.hidden)
  const cards = list.filter((w) => w.card).map((w) => ({ id: w.id, C: cardFor(w.id, w.card!) }))
  const first = user.value?.name.split(' ')[0]
  const today = fmtDate(new Date())

  return (
    <div class="space space-home">
      <a class="home-brand" href="/" aria-label="BooGoo"><Lockup size={26} /></a>
      <SkyWindow />
      <header class="home-head">
        <p class="eyebrow">{today} · {t('cityBishkek')}</p>
        <h1 class="greeting">{t(phaseAt(bishkekHour()).greet)}{first ? `, ${first}` : ''}</h1>
      </header>
      <main class="content">
        <InstallHint />
        <WhatsNew />
        {cards.map(({ id, C }) => <Suspense key={id} fallback={<div class="poll skeleton" />}><C /></Suspense>)}
        <h2 class="section-title">{t('yourWidgets')}</h2>
        <ul class="kerege">
          {list.map((w) => <li key={w.id}><WidgetTile w={w} /></li>)}
        </ul>
      </main>
    </div>
  )
}

/** Widgets that changed since this person last looked, with their notes in the person's language. */
function WhatsNew() {
  const list = updates.value.filter((u) => u.notes.length && findWidget(u.id))
  if (!list.length) return null
  return (
    <section class="whats-new" aria-label={t('whatsNew')}>
      <h2 class="section-title">{t('whatsNew')}</h2>
      <ul>
        {list.map((u) => (
          <li><b>{loc(findWidget(u.id)!.title)}</b> <small class="muted">{t('versionShort')} {u.version}</small>
            {u.notes.map((n) => <p>{loc(n.notes)}</p>)}
          </li>
        ))}
      </ul>
      <button class="ghost small-btn" onClick={() => list.forEach((u) => markSeen(u.id))}>{t('gotIt')}</button>
    </section>
  )
}
