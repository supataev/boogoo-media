import { signal } from '@preact/signals'

export const path = signal(location.pathname)

export function navigate(to: string, replace = false) {
  if (to === location.pathname + location.search) return
  history[replace ? 'replaceState' : 'pushState'](null, '', to)
  path.value = location.pathname
  window.scrollTo(0, 0)
}

/** Back inside the app; falls back to home when there is no in-app history (e.g. opened from a link). */
export function goBack(fallback = '/') {
  if (history.state?.inApp) history.back()
  else navigate(fallback, true)
}

window.addEventListener('popstate', () => { path.value = location.pathname })

// Mark entries we create so goBack knows whether "back" stays inside the app.
const push = history.pushState.bind(history)
history.pushState = (_s, t, u) => push({ inApp: true }, t, u)
