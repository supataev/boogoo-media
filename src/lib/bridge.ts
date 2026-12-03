// BooGoo widget bridge, v1: how the shell talks to widgets that run on their own site
// (e.g. https://mandelbrot.boogoo.media/) inside a frame. Messages are plain objects sent
// with postMessage, always to and from the widget's exact origin.
//
//   widget → shell  { type: 'boogoo:hello', v: 1 }            "I'm ready, tell me the context"
//   shell → widget  { type: 'boogoo:context', v: 1, lang, theme }   sent on hello and on every change
//
// The widget also gets the language in its address when it opens: ?lang=ky|ru|en.
// Nothing here gives the widget the user's session; later versions add explicit, permission-checked
// requests (who is playing, save my data, …) with the same message shape.
import { effect } from '@preact/signals'
import { lang, type Lang } from './i18n'

export const BRIDGE_VERSION = 1
export type WidgetContext = { type: 'boogoo:context'; v: 1; lang: Lang; theme: 'dark' | 'light' }

const context = (): WidgetContext => ({ type: 'boogoo:context', v: BRIDGE_VERSION, lang: lang.value, theme: 'dark' })

/** The frame address with the current language added (keeps any query the widget already uses). */
export function widgetUrl(src: string) {
  const u = new URL(src, location.href)
  u.searchParams.set('lang', lang.value)
  return u.origin === location.origin ? u.pathname + u.search + u.hash : u.toString()
}

/** Connect one frame: answer its hello, and push the context again whenever it changes. Returns a disconnect function. */
export function connectFrame(frame: HTMLIFrameElement, src: string) {
  const origin = new URL(src, location.href).origin
  const send = () => frame.contentWindow?.postMessage(context(), origin)
  const onMessage = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || e.origin !== origin) return
    if (e.data?.type === 'boogoo:hello') send()
  }
  addEventListener('message', onMessage)
  const stop = effect(() => { void lang.value; send() })
  return () => { removeEventListener('message', onMessage); stop() }
}
