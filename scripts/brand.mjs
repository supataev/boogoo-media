// Builds every BooGoo brand asset from the construction specs in the brand sheet v2 (3 Dec 2026).
// One source of truth: change a number here, run `node scripts/brand.mjs`, and every SVG updates.
//   node scripts/brand.mjs            → public/brand/*.svg, public/favicon.svg, src/brand/paths.ts
import { mkdirSync, writeFileSync } from 'node:fs'

export const COLORS = {
  blue: '#3355E0',   // Bugu Blue: primary, tile, links, key UI
  night: '#0D1226',  // dark surfaces, header, splash
  signal: '#7290FF', // accent on dark, tagline on dark
  ink: '#15171C',    // wordmark and text on light
  paper: '#F5F6FA',  // light surfaces
  ember: '#F0A04B',  // optional warm accent, graphics only (never text on blue)
}

const r2 = (n) => Math.round(n * 100) / 100
const pt = (p) => `${r2(p[0])} ${r2(p[1])}`

// ---------------------------------------------------------------- the mark (antlers)
// 96-unit grid. Mirror axis x = 48. Optical centre (48, 47).
const P = [[48, 46], [44, 37], [36, 32], [30, 21]]            // left beam, cubic
const bez = (t) => [0, 1].map((k) => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k] + 3 * (1 - t) * t ** 2 * P[2][k] + t ** 3 * P[3][k])
const tine = (t, deg, len) => {                                // pointing outward (left), below horizontal
  const a = (deg * Math.PI) / 180, s = bez(t)
  return [s, [s[0] - Math.cos(a) * len, s[1] + Math.sin(a) * len]]
}
const mirror = (p) => [96 - p[0], p[1]]

/** Antler glyph strokes on the 96 grid. micro = the ≤32 px cut (one tine pair, heavier strokes). */
function glyph(micro = false) {
  const w = micro ? { stem: 9.6, beam: 9.0, tine: 8.2 } : { stem: 6.2, beam: 5.8, tine: 4.9 }
  const beamL = `M${pt(P[0])}C${pt(P[1])} ${pt(P[2])} ${pt(P[3])}`
  const beamR = `M${pt(mirror(P[0]))}C${pt(mirror(P[1]))} ${pt(mirror(P[2]))} ${pt(mirror(P[3]))}`
  const tines = micro ? [tine(0.64, 8, 10)] : [tine(0.64, 8, 10), tine(0.42, 40, 10.5)]
  const tinePath = tines.map(([a, b]) => `M${pt(a)}L${pt(b)}M${pt(mirror(a))}L${pt(mirror(b))}`).join('')
  return { stem: 'M48 74L48 46', beams: beamL + beamR, tines: tinePath, w, scale: micro ? 1.22 : 1.1 }
}

/** The glyph as SVG elements, scaled about the optical centre. */
function glyphSvg(color, micro = false) {
  const g = glyph(micro)
  const tr = `translate(48 47) scale(${g.scale}) translate(-48 -47)`
  const s = (d, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  return `<g transform="${tr}">${s(g.stem, g.w.stem)}${s(g.beams, g.w.beam)}${s(g.tines, g.w.tine)}</g>`
}

/** App tile: Bugu Blue rounded square (corner 27 on 96), white antlers. bleed = no corners (iOS/maskable). */
function tileSvg({ size = 96, micro = false, bleed = false, bg = COLORS.blue, fg = '#FFFFFF', inner = 1 } = {}) {
  const k = inner // glyph scale inside the tile (maskable keeps it in the central 66%)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}">` +
    (bleed ? `<rect width="96" height="96" fill="${bg}"/>` : `<rect width="96" height="96" rx="27" fill="${bg}"/>`) +
    `<g transform="translate(48 47) scale(${k}) translate(-48 -47)">${glyphSvg(fg, micro)}</g></svg>`
}

/** Round avatar version. */
const avatarSvg = (size = 96) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}"><circle cx="48" cy="48" r="48" fill="${COLORS.blue}"/>` +
  `<g transform="translate(48 48) scale(.9) translate(-48 -47)">${glyphSvg('#FFFFFF')}</g></svg>`

// ---------------------------------------------------------------- the wordmark
// Monoline 10, round caps. x-height 76 (circle r 33 on the centreline + half stroke).
// "oo": two circles pulled together (waist gap 0.55 × stroke), S-curves leave each circle at 58°.
// g: bowl r 33; stem into a half-circle hook (r 0.84 × bowl) that turns back up.
const SW = 10, R = 33, XH = 76, CY = -38
const OUT = R + SW / 2                       // outer radius 38
const D = 2 * OUT + 0.55 * SW                // centre distance of the two o's
const TH = (58 * Math.PI) / 180

function infinity(x0) {                      // x0 = left outer edge
  const L = [x0 + OUT, CY], Rc = [L[0] + D, CY]
  const at = (c, deg) => [c[0] + R * Math.cos((deg * Math.PI) / 180), c[1] + R * Math.sin((deg * Math.PI) / 180)]
  const A = at(L, -58), B = at(L, 58), C = at(Rc, 180 + 58), Dp = at(Rc, 180 - 58)
  const t1 = [Math.sin(TH), -Math.cos(TH)]   // travel direction B→C (right, up)
  const t2 = [-Math.sin(TH), -Math.cos(TH)]  // travel direction D→A (left, up)
  const h = 0.62 * Math.hypot(C[0] - B[0], C[1] - B[1]) / 2
  const add = (p, v, s) => [p[0] + v[0] * s, p[1] + v[1] * s]
  const d = `M${pt(A)}A${R} ${R} 0 1 0 ${pt(B)}` +
    `C${pt(add(B, t1, h))} ${pt(add(C, t1, -h))} ${pt(C)}` +
    `A${R} ${R} 0 1 1 ${pt(Dp)}` +
    `C${pt(add(Dp, t2, h))} ${pt(add(A, t2, -h))} ${pt(A)}`
  return { d, right: Rc[0] + OUT }
}

function letterB(x0) {                       // stem on the left, bowl to the right
  const cx = x0 + OUT, sx = cx - R
  return { d: `M${pt([sx, CY - XH * 1.08])}L${pt([sx, CY])}M${pt([cx + R, CY])}A${R} ${R} 0 1 0 ${pt([cx - R, CY])}A${R} ${R} 0 1 0 ${pt([cx + R, CY])}`, right: cx + OUT }
}

function letterG(x0) {                       // bowl, stem on the right into an open hook
  const cx = x0 + OUT, sx = cx + R, hr = 0.84 * R, hy = 4
  return {
    d: `M${pt([cx + R, CY])}A${R} ${R} 0 1 0 ${pt([cx - R, CY])}A${R} ${R} 0 1 0 ${pt([cx + R, CY])}` +
      `M${pt([sx, CY - R])}L${pt([sx, hy])}A${hr} ${hr} 0 0 1 ${pt([sx - 2 * hr, hy])}`,
    right: cx + OUT,
  }
}

/** The wordmark: "boo" in one colour, "goo" in the other. Optical gaps from the sheet (× x-height). */
function wordmark() {
  const b = letterB(0)
  const oo1 = infinity(b.right + 0.12 * XH)
  const g = letterG(oo1.right + 0.10 * XH)
  const oo2 = infinity(g.right + 0.13 * XH)
  const top = CY - XH * 1.08 - SW / 2, bottom = 4 + 0.84 * R + SW / 2
  return { boo: b.d + oo1.d, goo: g.d + oo2.d, width: oo2.right + SW / 2, top, height: bottom - top }
}

const WM = wordmark()
function wordmarkSvg(boo, goo, height = 80) {
  const pad = SW / 2, vb = `${-pad} ${r2(WM.top)} ${r2(WM.width + pad)} ${r2(WM.height)}`
  const w = r2((height * (WM.width + pad)) / WM.height)
  const s = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${height}">${s(WM.boo, boo)}${s(WM.goo, goo)}</svg>`
}

// ---------------------------------------------------------------- write files
const out = (p, s) => { writeFileSync(p, s); console.log('wrote', p) }
mkdirSync('public/brand', { recursive: true })
mkdirSync('src/brand', { recursive: true })

out('public/brand/mark-tile.svg', tileSvg({ size: 512 }))
out('public/brand/mark-tile-micro.svg', tileSvg({ size: 32, micro: true }))
out('public/brand/mark-bleed.svg', tileSvg({ size: 1024, bleed: true }))              // iOS 1024 (OS rounds it)
out('public/brand/mark-maskable.svg', tileSvg({ size: 512, bleed: true, inner: 0.82 })) // Android: glyph in the safe 66 %
out('public/brand/mark-avatar.svg', avatarSvg(1080))
out('public/brand/mark-mono-black.svg', tileSvg({ size: 512, bg: '#000000' }))
out('public/brand/mark-mono-white.svg', tileSvg({ size: 512, bg: '#FFFFFF', fg: COLORS.blue }))
out('public/brand/wordmark-light.svg', wordmarkSvg(COLORS.ink, COLORS.blue))   // P1 on light
out('public/brand/wordmark-dark.svg', wordmarkSvg('#FFFFFF', COLORS.signal))   // P1 on dark
out('public/favicon.svg', tileSvg({ size: 32, micro: true }))

// Inline data for the app (no extra requests): glyph strokes and wordmark paths.
const gm = glyph(false), gu = glyph(true)
out('src/brand/paths.ts', `// Generated by scripts/brand.mjs from the brand sheet v2. Do not edit by hand.
export const BRAND = ${JSON.stringify(COLORS, null, 2)} as const
export const GLYPH = ${JSON.stringify({ stem: gm.stem, beams: gm.beams, tines: gm.tines, w: gm.w, scale: gm.scale })} as const
export const GLYPH_MICRO = ${JSON.stringify({ stem: gu.stem, beams: gu.beams, tines: gu.tines, w: gu.w, scale: gu.scale })} as const
export const WORDMARK = ${JSON.stringify({ boo: WM.boo, goo: WM.goo, viewBox: `${-SW / 2} ${r2(WM.top)} ${r2(WM.width + SW / 2)} ${r2(WM.height)}`, stroke: SW })} as const
`)

// ---------------------------------------------------------------- PNG icons (resvg)
const { Resvg } = await import('@resvg/resvg-js')
const png = (svg, size, file) => {
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: size } })
  out(file, r.render().asPng())
}
mkdirSync('public/icons', { recursive: true })
png(tileSvg({ size: 192 }), 192, 'public/icons/icon-192.png')
png(tileSvg({ size: 512 }), 512, 'public/icons/icon-512.png')
png(tileSvg({ size: 512, bleed: true, inner: 0.82 }), 512, 'public/icons/maskable-512.png')
png(tileSvg({ size: 180, bleed: true }), 180, 'public/icons/apple-touch-icon.png')     // iOS rounds the corners
png(tileSvg({ size: 1024, bleed: true }), 1024, 'public/brand/icon-ios-1024.png')
png(tileSvg({ size: 32, micro: true }), 32, 'public/icons/favicon-32.png')
png(tileSvg({ size: 16, micro: true }), 16, 'public/icons/favicon-16.png')
png(avatarSvg(1080), 1080, 'public/brand/avatar-1080.png')

// Social card 1200 × 630 (links shared in chats): Night background, mark + wordmark + tagline, big faint antlers.
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<rect width="1200" height="630" fill="${COLORS.night}"/>
<g transform="translate(760 -40) scale(7.2)" opacity=".18">${glyphSvg('#3355E0')}</g>
<g transform="translate(150 215) scale(1.75)">${tileSvg({ size: 96 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
<g transform="translate(345 300) scale(.82)"><path d="${WM.boo}" fill="none" stroke="#FFFFFF" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/><path d="${WM.goo}" fill="none" stroke="${COLORS.signal}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/></g>
<text x="350" y="370" fill="${COLORS.signal}" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="15">MEDIA PLATFORM</text>
<text x="150" y="560" fill="${COLORS.signal}" font-family="Helvetica, Arial, sans-serif" font-size="24" letter-spacing="1">boogoo.media</text>
</svg>`
out('public/brand/og.svg', og)
const ogr = new Resvg(og, { fitTo: { mode: 'width', value: 1200 }, font: { loadSystemFonts: true } })
out('public/brand/og.png', ogr.render().asPng())

// Shared tokens for widgets: <link rel="stylesheet" href="https://boogoo.media/brand/tokens.css">
out('public/brand/tokens.css', `/* BooGoo brand tokens (brand sheet v2). Generated by scripts/brand.mjs; use in every widget. */
:root {
  --bg-blue: ${COLORS.blue};     /* Bugu Blue: primary buttons, links on light, key UI */
  --bg-night: ${COLORS.night};   /* dark surfaces, widget background */
  --bg-signal: ${COLORS.signal}; /* accent and links on dark */
  --bg-ink: ${COLORS.ink};       /* text on light */
  --bg-paper: ${COLORS.paper};   /* light surfaces, text on dark */
  --bg-ember: ${COLORS.ember};   /* small warm graphics only, never text on blue */
  --bg-surface: #161E3D;         /* cards on Night */
  --bg-line: #27315F;            /* dividers on Night */
  --bg-muted: #9CA6CF;           /* secondary text on Night */
  --bg-radius: 20px;
  --bg-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}
`)
