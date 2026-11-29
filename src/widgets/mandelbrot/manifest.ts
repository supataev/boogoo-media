import type { WidgetManifest } from '../types'

// The explorer is a self-contained static page, copied unchanged from supataev/fractol (branch `explorer`)
// by scripts/sync-explorer.mjs into public/apps/mandelbrot/index.html. Do not edit that file here.
export default {
  id: 'mandelbrot',
  kind: 'frame',
  // Cloudflare Pages serves folders at '/dir/' (and redirects '/dir/index.html' there); Vite's dev server needs the file name.
  src: import.meta.env.DEV ? '/apps/mandelbrot/index.html' : '/apps/mandelbrot/',
  title: { ru: 'Мандельброт', en: 'Mandelbrot' },
  subtitle: { ru: 'Бесконечный фрактал', en: 'Infinite fractal' },
  colors: ['#1b1f5e', '#e0458b'],
  icon: '<path d="M12 3.2c1.1 0 2 .8 2 1.8 0 .6-.3 1.1-.7 1.4 2.6.5 4.7 2.4 5.4 4.9.4-.3.9-.4 1.4-.4 1 0 1.8.9 1.8 2s-.8 2-1.8 2c-.6 0-1.1-.3-1.4-.7-.9 2.9-3.6 5-6.7 5s-5.8-2.1-6.7-5c-.3.4-.8.7-1.4.7-1 0-1.8-.9-1.8-2s.8-2 1.8-2c.5 0 1 .2 1.4.4.7-2.5 2.8-4.4 5.4-4.9-.4-.3-.7-.8-.7-1.4 0-1 .9-1.8 2-1.8Z" fill="currentColor"/>',
} satisfies WidgetManifest
