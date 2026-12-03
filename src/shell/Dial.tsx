import { useEffect, useRef, useState } from 'preact/hooks'
import { t } from '../lib/i18n'
import { navigate, path } from '../lib/router'
import { SPACES, searchOpen, spaceFor, type Space } from './spaces'
import { TundukMark } from './Tunduk'

const RADIUS = 122          // px from the tunduk centre to each place
const ARC_FROM = 166, ARC_TO = 14 // degrees: left → right over the top (ends lifted so labels clear the edge)
const PICK_MIN = 46         // a drag shorter than this picks nothing

const angleOf = (i: number) => ARC_FROM + ((ARC_TO - ARC_FROM) * i) / (SPACES.length - 1)
const posOf = (i: number) => {
  const a = (angleOf(i) * Math.PI) / 180
  return { x: Math.cos(a) * RADIUS, y: -Math.sin(a) * RADIUS }
}

export function go(s: Space) {
  if (s.action === 'search') searchOpen.value = true
  else if (s.path) navigate(s.path)
}

/**
 * The tunduk dial: one round control at the bottom, in the thumb's reach.
 *  - tap: the places fan out on a half circle; tap one.
 *  - press and slide: the place under the thumb lights up; let go to open it (one gesture).
 * Every place is a real button with a label, so it also works with a keyboard or screen reader.
 */
export function Dial() {
  const [open, setOpen] = useState(false)
  const [hot, setHot] = useState<number | null>(null)
  const hotRef = useRef<number | null>(null)
  const origin = useRef<{ x: number; y: number; moved: boolean; wasOpen: boolean } | null>(null)
  const current = spaceFor(path.value)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  const pick = (x: number, y: number, o = origin.current) => {
    if (!o) return null
    const dx = x - o.x, dy = y - o.y
    if (Math.hypot(dx, dy) < PICK_MIN || dy > 20) return null
    let best = 0, bestD = Infinity
    SPACES.forEach((_, i) => { const p = posOf(i); const d = Math.hypot(p.x - dx, p.y - dy); if (d < bestD) { bestD = d; best = i } })
    return best
  }

  const onDown = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2, moved: false, wasOpen: open }
    setOpen(true)
    // Follow the finger on the whole page: the release may land on a fanned-out item, not on the hub.
    const mv = (ev: PointerEvent) => onMove(ev)
    const end = (ev: PointerEvent) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', cancel); onUp(ev) }
    const cancel = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', cancel); origin.current = null; setHot(null) }
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', cancel)
  }
  const onMove = (e: PointerEvent) => {
    if (!origin.current) return
    const i = pick(e.clientX, e.clientY)
    if (i !== null) origin.current.moved = true
    if (i !== hotRef.current) { hotRef.current = i; setHot(i); if (i !== null) navigator.vibrate?.(6) }
  }
  const onUp = (e: PointerEvent) => {
    const o = origin.current
    origin.current = null
    const i = o ? pick(e.clientX, e.clientY, o) : null
    setHot(null); hotRef.current = null
    if (o?.moved && i !== null) { setOpen(false); go(SPACES[i]) }
    else if (o && !o.moved && o.wasOpen) setOpen(false) // tapping the tunduk again closes the fan
    // a first plain tap leaves the fan open for tapping
  }

  return (
    <>
      {open && <div class="dial-scrim" onClick={() => setOpen(false)} />}
      <nav class={`dial ${open ? 'open' : ''}`} aria-label="BooGoo">
        <ul class="dial-ring" hidden={!open}>
          {SPACES.map((s, i) => {
            const p = posOf(i)
            const here = s.id === current.id
            return (
              <li style={{ transform: `translate(${p.x}px, ${p.y}px)`, transitionDelay: `${i * 22}ms` }}>
                <button class={`dial-item ${hot === i ? 'hot' : ''} ${here ? 'here' : ''}`} aria-current={here ? 'page' : undefined}
                  onClick={() => { setOpen(false); go(s) }}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.icon} /></svg>
                  <span>{t(s.label)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <button class="dial-hub" aria-expanded={open} aria-label={open ? t('closeMenu') : t('openMenu')}
          onPointerDown={onDown as any}
          onClick={(e) => { if ((e as MouseEvent).detail === 0) setOpen(!open) /* keyboard */ }}
        >
          <TundukMark size={34} open={open} />
        </button>
        {!open && <span class="dial-here" aria-hidden="true">{t(current.label)}</span>}
      </nav>
    </>
  )
}
