// BooGoo widget bridge v2 (docs/widget-contract.md): how the shell talks to frame widgets, the
// ones on their own site (e.g. https://mandelbrot.boogoo.media/). Plain postMessage objects, only
// to and from the widget's exact origin. The widget's identity comes from which frame and origin
// a message arrives on, never from the message itself.
//
//   widget → shell  boogoo:hello {version?} | boogoo:emit {event,data} | boogoo:subscribe {events}
//                   boogoo:open {widget,path?,params?} | boogoo:notify {badge?,text?}
//   shell → widget  boogoo:context {lang,theme,widget} | boogoo:event {event,data,from} | boogoo:ack {re,ok,error?}
//
// v1 widgets (hello + context only) keep working unchanged.
import { effect, signal } from '@preact/signals'
import { bus, type BusResult } from './bus'
import { lang, type Lang } from './i18n'
import { track, WIDGET_EVENTS, type EventName } from './track'

export const BRIDGE_VERSION = 2
export type WidgetContext = { type: 'boogoo:context'; v: number; lang: Lang; theme: 'dark' | 'light'; widget: string }

/** Versions frame widgets reported in their hello this session, e.g. { mandelbrot: '2.0.0' }. */
export const runtimeVersions = signal<Record<string, string>>({})

/** The frame address with the current language added (keeps any query the widget already uses). */
export function widgetUrl(src: string, extra?: URLSearchParams) {
  const u = new URL(src, location.href)
  extra?.forEach((v, k) => u.searchParams.set(k, v))
  u.searchParams.set('lang', lang.value)
  return u.origin === location.origin ? u.pathname + u.search + u.hash : u.toString()
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Connect one frame widget to the shell. Returns a disconnect function. */
export function connectFrame(frame: HTMLIFrameElement, src: string, widget: string) {
  const origin = new URL(src, location.href).origin
  const post = (msg: object) => frame.contentWindow?.postMessage({ v: BRIDGE_VERSION, ...msg }, origin)
  const sendContext = () => post({ type: 'boogoo:context', lang: lang.value, theme: 'dark', widget })
  const subs: Array<() => void> = []

  const onMessage = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || e.origin !== origin) return
    const m = e.data
    if (!m || typeof m !== 'object' || typeof m.type !== 'string' || !m.type.startsWith('boogoo:')) return
    const ack = (r: BusResult) => { if (m.id !== undefined) post({ type: 'boogoo:ack', re: m.id, ...r }) }

    switch (m.type) {
      case 'boogoo:hello':
        if (m.version) runtimeVersions.value = { ...runtimeVersions.value, [widget]: str(m.version, 40) }
        sendContext()
        break
      case 'boogoo:emit':
        ack(bus.emit(widget, str(m.event, 80), m.data))
        break
      case 'boogoo:subscribe': {
        const events = Array.isArray(m.events) ? m.events.slice(0, 50).map((x: unknown) => str(x, 80)) : []
        for (const pattern of events) {
          subs.push(bus.on(widget, pattern, (ev) => post({ type: 'boogoo:event', event: ev.event, data: ev.data, from: ev.from })))
        }
        ack({ ok: true })
        break
      }
      case 'boogoo:open': {
        const params: Record<string, string> = {}
        if (m.params && typeof m.params === 'object') for (const [k, v] of Object.entries(m.params)) params[k] = str(v, 500)
        ack(bus.open(widget, str(m.widget, 40), str(m.path), params))
        break
      }
      case 'boogoo:track': {
        // Widgets are measured like the shell: only the PRD's widget events, app_id stamped here.
        const name = str(m.name, 40)
        if (!WIDGET_EVENTS.has(name)) { ack({ ok: false, error: 'not-a-widget-event' }); break }
        track(name as EventName, m.props && typeof m.props === 'object' ? m.props : {}, { app_id: widget, app_version: runtimeVersions.value[widget] })
        ack({ ok: true })
        break
      }
      case 'boogoo:notify':
        ack(bus.notify(widget, { badge: m.badge, text: m.text && typeof m.text === 'object' ? m.text : undefined }))
        break
      default:
        ack({ ok: false, error: 'unknown-type' })
    }
  }

  addEventListener('message', onMessage)
  const stop = effect(() => { void lang.value; sendContext() })
  return () => { removeEventListener('message', onMessage); stop(); subs.forEach((u) => u()) }
}
