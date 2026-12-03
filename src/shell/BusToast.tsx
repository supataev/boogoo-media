import { useEffect } from 'preact/hooks'
import { toast } from '../lib/bus'
import { loc } from '../lib/i18n'
import { navigate } from '../lib/router'
import { findWidget } from '../widgets'

/** A short message a widget sent with boogoo:notify; tapping it opens that widget. */
export function BusToast() {
  const m = toast.value
  useEffect(() => { if (!m) return; const id = setTimeout(() => { toast.value = null }, 6000); return () => clearTimeout(id) }, [m])
  const w = m && findWidget(m.from)
  if (!m || !w) return null
  return (
    <button class="bus-toast" aria-live="polite" onClick={() => { toast.value = null; navigate(`/w/${w.id}`) }}
      style={{ '--c0': w.colors[0], '--c1': w.colors[1] } as any}>
      <span class="tile-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={w.iconPath} fill="currentColor" /></svg></span>
      <span><b>{loc(w.title)}</b><br />{loc(m.text)}</span>
    </button>
  )
}
