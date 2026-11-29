import { lazy, Suspense } from 'preact/compat'
import type { ComponentType } from 'preact'
import { authReady, user } from '../lib/backend'
import { loc, t } from '../lib/i18n'
import { navigate } from '../lib/router'
import { widgets } from '../widgets'
import type { WidgetManifest } from '../widgets/types'
import { InstallHint } from './InstallHint'
import { TopBar } from './TopBar'

const lazyCards = new Map<string, ComponentType>()
const cardFor = (id: string, load: NonNullable<WidgetManifest['card']>) => {
  if (!lazyCards.has(id)) lazyCards.set(id, lazy(load) as ComponentType)
  return lazyCards.get(id)!
}

export function Launcher() {
  const list = widgets.value.filter((w) => !w.hidden)
  const cards = list.filter((w) => w.card).map((w) => ({ id: w.id, C: cardFor(w.id, w.card!) }))
  const name = user.value?.name.split(' ')[0]
  return (
    <div class="screen launcher">
      <TopBar />
      <main class="content">
        <h1 class="greeting">{authReady.value && name ? `${t('hello')}, ${name}` : t('welcome')}</h1>
        <InstallHint />
        {cards.map(({ id, C }) => <Suspense key={id} fallback={<div class="poll skeleton" />}><C /></Suspense>)}
        <h2 class="section-title">{t('apps')}</h2>
        <ul class="grid">
          {list.map((w) => <li key={w.id}><AppIcon w={w} /></li>)}
        </ul>
      </main>
    </div>
  )
}

export function AppIcon({ w }: { w: WidgetManifest }) {
  return (
    <a class="app" href={`/w/${w.id}`} onClick={(e) => { e.preventDefault(); navigate(`/w/${w.id}`) }}>
      <span class="app-icon" style={{ background: `linear-gradient(145deg, ${w.colors[0]}, ${w.colors[1]})` }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={w.iconPath} fill="currentColor" /></svg>
      </span>
      <span class="app-name">{loc(w.title)}</span>
    </a>
  )
}
