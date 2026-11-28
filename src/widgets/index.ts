import type { WidgetManifest } from './types'
import qotd from './qotd/manifest'
import mandelbrot from './mandelbrot/manifest'

/** Adding a widget = one folder + one line here. The order here is the order on the home screen. */
export const widgets: WidgetManifest[] = [qotd, mandelbrot]

export const findWidget = (id: string) => widgets.find((w) => w.id === id)
