// BooGoo brand marks, drawn inline from the generated paths (scripts/brand.mjs). No image requests.
import { GLYPH, GLYPH_MICRO, WORDMARK } from './paths'

/** The antler glyph alone (white by default), on the 96 grid. */
export function Glyph({ color = '#fff', micro = false }: { color?: string; micro?: boolean }) {
  const g = micro ? GLYPH_MICRO : GLYPH
  const s = (d: string, w: number) => <path d={d} fill="none" stroke={color} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />
  return <g transform={`translate(48 47) scale(${g.scale}) translate(-48 -47)`}>{s(g.stem, g.w.stem)}{s(g.beams, g.w.beam)}{s(g.tines, g.w.tine)}</g>
}

/** The app tile: Bugu Blue rounded square with white antlers. Sizes ≤ 32 px use the micro cut. */
export function MarkTile({ size = 32, label }: { size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect width="96" height="96" rx="27" fill="var(--blue)" />
      <Glyph micro={size <= 32} />
    </svg>
  )
}

/** "boogoo": boo in white (on dark) or ink (on light), goo in Signal (dark) or Bugu Blue (light). Min 64 px wide. */
export function Wordmark({ height = 28, onLight = false, label = 'boogoo' }: { height?: number; onLight?: boolean; label?: string }) {
  const [, , w, h] = WORDMARK.viewBox.split(' ').map(Number)
  const s = (d: string, c: string) => <path d={d} fill="none" stroke={c} stroke-width={WORDMARK.stroke} stroke-linecap="round" stroke-linejoin="round" />
  return (
    <svg viewBox={WORDMARK.viewBox} height={height} width={(height * w) / h} role="img" aria-label={label}>
      {s(WORDMARK.boo, onLight ? 'var(--ink)' : '#fff')}{s(WORDMARK.goo, onLight ? 'var(--blue)' : 'var(--signal)')}
    </svg>
  )
}

/** Mark + wordmark; stacked adds MEDIA PLATFORM underneath (splash, first launch). */
export function Lockup({ size = 28, stacked = false }: { size?: number; stacked?: boolean }) {
  return stacked ? (
    <div class="lockup stacked">
      <MarkTile size={size * 2.2} />
      <Wordmark height={size * 1.55} />
      <span class="tagline">MEDIA PLATFORM</span>
    </div>
  ) : (
    <div class="lockup"><MarkTile size={size} /><Wordmark height={size * 0.95} /></div>
  )
}
