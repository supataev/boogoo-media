import { useEffect, useRef, useState } from 'preact/hooks'
import { user } from '../../lib/backend'
import { t } from '../../lib/i18n'
import type { ScreenPos, SkyNode } from './sky3d'

/**
 * Sample people for design work, shown only in development (never on the live site, CLAUDE.md rule 3).
 * Live: only you, until the friends core exists (roadmap block 3–4).
 * Friend links point to "you"; suggestions link to the friends they share with you.
 */
const SHOW_SAMPLE = import.meta.env.DEV
const SAMPLE: SkyNode[] = [
  { id: 'aibek', kind: 'friend', label: 'Айбек', links: ['you'] },
  { id: 'nurai', kind: 'friend', label: 'Нурай', links: ['you'] },
  { id: 'tilek', kind: 'friend', label: 'Тилек', links: ['you'] },
  { id: 'gulzat', kind: 'friend', label: 'Гүлзат', links: ['you'] },
  { id: 'bekzat', kind: 'friend', label: 'Бекзат', links: ['you'] },
  { id: 'aigerim', kind: 'friend', label: 'Айгерим', links: ['you'] },
  { id: 'emil', kind: 'suggestion', label: 'Эмил', links: ['aibek', 'tilek'] },
  { id: 'jamila', kind: 'suggestion', label: 'Жамиля', links: ['nurai'] },
  { id: 'azamat', kind: 'suggestion', label: 'Азамат', links: ['bekzat', 'gulzat', 'aigerim'] },
]

/** Асман: your people as a sky. You are Temir Kazyk (the Pole Star) at the centre; friends circle you. */
export function Sky() {
  const me = user.value?.name.split(' ')[0] || t('you')
  const nodes: SkyNode[] = [{ id: 'you', kind: 'you', label: me, links: [] }, ...(SHOW_SAMPLE ? SAMPLE : [])]
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<Record<string, HTMLSpanElement | null>>({})
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const [mode, setMode] = useState<'sky' | 'list'>('sky')
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)

  useEffect(() => {
    if (mode !== 'sky') return
    let dispose: (() => void) | undefined, cancelled = false
    import('./sky3d').then(({ mountSky, webglAvailable }) => {
      if (cancelled) return
      if (!webglAvailable()) { setFailed(true); setMode('list'); return }
      try {
        dispose = mountSky(canvas.current!, nodes, {
          reducedMotion: reduced,
          onPick: setPicked,
          onFrame: (ps: ScreenPos[]) => {
            for (const p of ps) {
              const el = labels.current[p.id]
              if (!el) continue
              el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, 14px)`
              el.style.opacity = p.visible ? String(Math.max(0.25, Math.min(1, 1.6 - p.z * 0.9))) : '0'
            }
          },
        })
      } catch { setFailed(true); setMode('list') }
    })
    return () => { cancelled = true; dispose?.() }
  }, [mode])

  const sel = nodes.find((n) => n.id === picked)
  const mutual = (n: SkyNode) => n.links.filter((l) => l !== 'you').length

  return (
    <div class="space space-sky">
      <header class="space-head">
        <h1>{t('spaceSky')}</h1>
        {SHOW_SAMPLE && <span class="chip-muted">{t('sampleData')}</span>}
        <span class="spacer" />
        <div class="segmented small" role="radiogroup">
          <button role="radio" aria-checked={mode === 'sky'} class={mode === 'sky' ? 'on' : ''} disabled={failed} onClick={() => setMode('sky')}>{t('skyView')}</button>
          <button role="radio" aria-checked={mode === 'list'} class={mode === 'list' ? 'on' : ''} onClick={() => setMode('list')}>{t('listView')}</button>
        </div>
      </header>

      {mode === 'sky' ? (
        <div class="sky-stage">
          <canvas ref={canvas} aria-label={t('spaceSky')} role="img" />
          {nodes.map((n) => (
            <span ref={(el) => { labels.current[n.id] = el }} class={`sky-label ${n.kind}`}>{n.label}</span>
          ))}
          <p class="sky-caption">{t('youAreCenter')}</p>
          {!SHOW_SAMPLE && <p class="sky-empty">{t('skyEmpty')}</p>}
        </div>
      ) : (
        <main class="content">
          {failed && <p class="muted small">{t('sky3dUnavailable')}</p>}
          {!SHOW_SAMPLE && <p class="muted">{t('skyEmpty')}</p>}
          <h2 class="section-title">{t('friends')}</h2>
          <ul class="people">{nodes.filter((n) => n.kind === 'friend').map((n) => <li><span class="avatar">{n.label[0]}</span>{n.label}</li>)}</ul>
          <h2 class="section-title">{t('mayKnow')}</h2>
          <ul class="people">{nodes.filter((n) => n.kind === 'suggestion').map((n) => <li><span class="avatar dim">{n.label[0]}</span>{n.label}<small class="muted">{mutual(n)} {t('mutual')}</small></li>)}</ul>
        </main>
      )}

      {sel && sel.kind !== 'you' && (
        <div class="person-card" role="dialog" aria-label={sel.label}>
          <span class={`avatar ${sel.kind === 'suggestion' ? 'dim' : ''}`}>{sel.label[0]}</span>
          <div>
            <b>{sel.label}</b>
            <p class="muted small">{sel.kind === 'friend' ? t('friends') : `${mutual(sel)} ${t('mutual')} · ${t('mayKnow')}`}</p>
          </div>
          <button class="icon-btn" aria-label={t('close')} onClick={() => setPicked(null)}>✕</button>
        </div>
      )}
      <div class="invite-cta">
        <button class="ghost" disabled>{t('inviteFriends')}</button>
        <small class="muted">{t('inviteSoon')}</small>
      </div>
    </div>
  )
}
