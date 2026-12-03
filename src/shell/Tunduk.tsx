import { useMemo } from 'preact/hooks'

let uid = 0

/**
 * The tunduk: the crown of the yurt, as on the Kyrgyz flag. A ring with two sets of three
 * crossed bars inside it. Drawn in code; `open` turns the lattice a quarter turn.
 */
export function TundukMark({ size = 30, open = false }: { size?: number; open?: boolean }) {
  const id = useMemo(() => `tk${++uid}`, [])
  const bars = [-17, 0, 17]
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true" class={`tunduk ${open ? 'open' : ''}`}>
      <defs><clipPath id={id}><circle r="40" /></clipPath></defs>
      <g clip-path={`url(#${id})`}>
        <g class="tunduk-lattice" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round">
          {bars.map((d) => <path d={`M ${d - 24} -46 Q ${d + 16} 0 ${d - 24} 46`} />)}
          {bars.map((d) => <path d={`M ${d + 24} -46 Q ${d - 16} 0 ${d + 24} 46`} />)}
        </g>
      </g>
      <circle r="42" fill="none" stroke="currentColor" stroke-width="7" />
    </svg>
  )
}
