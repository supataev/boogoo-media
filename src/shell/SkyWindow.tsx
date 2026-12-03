import { useEffect, useState } from 'preact/hooks'
import type { Key } from '../lib/i18n'

/** Hour in Bishkek (UTC+6), regardless of the phone's time zone. */
export const bishkekHour = () => (new Date().getUTCHours() + 6 + new Date().getUTCMinutes() / 60) % 24

type Phase = { name: string; greet: Key; sky: [string, string, string]; stars: number; sun?: string }
export function phaseAt(h: number): Phase {
  if (h >= 5 && h < 7) return { name: 'dawn', greet: 'greetMorning', sky: ['#2b3a67', '#c46d73', '#f6b26b'], stars: 0.2 }
  if (h >= 7 && h < 12) return { name: 'morning', greet: 'greetMorning', sky: ['#3f7fd6', '#7fb4ec', '#cfe6fb'], stars: 0, sun: '#fff6d8' }
  if (h >= 12 && h < 17) return { name: 'day', greet: 'greetDay', sky: ['#2f6fd0', '#5fa0ea', '#a9d3f7'], stars: 0, sun: '#fffbe9' }
  if (h >= 17 && h < 20) return { name: 'dusk', greet: 'greetEvening', sky: ['#3b2a5c', '#b85c62', '#f0a35e'], stars: 0.15 }
  if (h >= 20 && h < 23) return { name: 'evening', greet: 'greetEvening', sky: ['#0b1030', '#1d2a5a', '#3b3f7a'], stars: 0.8 }
  return { name: 'night', greet: 'greetNight', sky: ['#05060f', '#0c1230', '#1a2150'], stars: 1 }
}

/** Fixed pseudo-random stars (same sky every visit). */
const STARS = Array.from({ length: 46 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12345.678
  return { x: (a - Math.floor(a)) * 200 - 100, y: (b - Math.floor(b)) * 200 - 100, r: 0.5 + ((a * 7) % 1 + 1) % 1 * 1.1 }
}).filter((s) => Math.hypot(s.x, s.y) < 92)

/**
 * The view up through the tunduk, the crown of the yurt: the real sky for this hour in Bishkek,
 * the tunduk's lattice across it, and the roof poles (uuk) running out to the walls.
 */
export function SkyWindow() {
  const [h, setH] = useState(bishkekHour())
  useEffect(() => { const id = setInterval(() => setH(bishkekHour()), 60_000); return () => clearInterval(id) }, [])
  const p = phaseAt(h)
  const poles = Array.from({ length: 22 }, (_, i) => (i / 22) * Math.PI * 2)

  return (
    <div class={`sky-window phase-${p.name}`} aria-hidden="true">
      <svg viewBox="-200 -130 400 260" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="skyg" x1="0" y1="-1" x2="0" y2="1">
            <stop offset="0" stop-color={p.sky[0]} /><stop offset=".55" stop-color={p.sky[1]} /><stop offset="1" stop-color={p.sky[2]} />
          </linearGradient>
          <radialGradient id="felt" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(260)">
            <stop offset=".3" stop-color="#2a1d2a" /><stop offset="1" stop-color="#140f18" />
          </radialGradient>
          <clipPath id="hole"><circle r="78" /></clipPath>
        </defs>
        {/* felt roof */}
        <rect x="-200" y="-130" width="400" height="260" fill="url(#felt)" />
        {/* roof poles (uuk) from the ring to the walls */}
        <g stroke="#b8865a" stroke-width="3.2" stroke-linecap="round" opacity=".85">
          {poles.map((a) => <line x1={Math.cos(a) * 92} y1={Math.sin(a) * 92} x2={Math.cos(a) * 330} y2={Math.sin(a) * 330} />)}
        </g>
        {/* the sky through the opening */}
        <g clip-path="url(#hole)">
          <rect x="-80" y="-80" width="160" height="160" fill="url(#skyg)" />
          {p.stars > 0 && STARS.map((s, i) => <circle class="star" cx={s.x * 0.8} cy={s.y * 0.8} r={s.r} fill="#fff" opacity={p.stars * (0.5 + (i % 3) * 0.25)} style={{ animationDelay: `${(i % 7) * 0.6}s` }} />)}
          {p.sun && <circle cx="34" cy="-30" r="16" fill={p.sun} opacity=".9" />}
          {/* the tunduk lattice: two sets of three crossed bars */}
          <g fill="none" stroke="#c99a62" stroke-width="6" stroke-linecap="round">
            {[-26, 0, 26].map((d) => <path d={`M ${d - 46} -82 Q ${d + 8} 0 ${d - 46} 82`} />)}
            {[-26, 0, 26].map((d) => <path d={`M ${d + 46} -82 Q ${d - 8} 0 ${d + 46} 82`} />)}
          </g>
        </g>
        <circle r="80" fill="none" stroke="#d9a86a" stroke-width="7" />
        <circle r="88" fill="none" stroke="#7a5534" stroke-width="5" />
      </svg>
    </div>
  )
}
