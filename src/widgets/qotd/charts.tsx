// The chart follows the kind of data:
//  yes_no -> one split bar (two parts of a whole)
//  choice -> horizontal bars sorted by count (compare categories; long labels fit)
//  scale  -> columns in scale order with the average marked (a distribution)
import { lang, loc, LOCALE, t, votesLabel } from '../../lib/i18n'
import type { Poll, Result } from '../../lib/backend'

export const MIN_VOTES_FOR_PERCENT = 5

/** Percentages that add up to exactly 100 (largest remainder). */
export function percents(values: number[]) {
  const total = values.reduce((a, b) => a + b, 0)
  if (!total) return values.map(() => 0)
  const raw = values.map((v) => (v / total) * 100)
  const out = raw.map(Math.floor)
  let left = 100 - out.reduce((a, b) => a + b, 0)
  raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i]++ })
  return out
}

type Props = { poll: Poll; results: Result[] }

export function ResultChart({ poll, results }: Props) {
  const total = results.reduce((a, r) => a + r.votes, 0)
  const rows = poll.options.map((o) => ({ ...o, votes: results.find((r) => r.optionId === o.id)?.votes ?? 0 }))
  const pct = percents(rows.map((r) => r.votes))
  const data = rows.map((r, i) => ({ ...r, pct: pct[i], mine: r.id === poll.myOptionId }))

  return (
    <figure class="chart" aria-label={`${loc(poll.question)}: ${data.map((d) => `${loc(d.label)} ${d.pct}%`).join(', ')}`}>
      {total < MIN_VOTES_FOR_PERCENT ? (
        <p class="muted small">{t('tooFew')}</p>
      ) : poll.kind === 'yes_no' && data.length === 2 ? (
        <SplitBar data={data} />
      ) : poll.kind === 'scale' ? (
        <Histogram data={data} />
      ) : (
        <Bars data={data} />
      )}
      <figcaption class="muted small">{votesLabel(total)}</figcaption>
    </figure>
  )
}

type Row = { id: number; label: { ru: string; en?: string }; votes: number; pct: number; mine: boolean }
const Mine = () => <span class="mine-tag">{t('yourAnswer')}</span>

function SplitBar({ data }: { data: Row[] }) {
  const [a, b] = data
  return (
    <div class="split">
      <div class="split-labels">
        {[a, b].map((d, i) => (
          <div class={`split-label ${i ? 'right' : ''}`}>
            <span class={`big c${i}`}>{d.pct}%</span>
            <span>{loc(d.label)} {d.mine && <Mine />}</span>
          </div>
        ))}
      </div>
      <div class="split-bar" role="img" aria-hidden="true">
        <span class="seg c0" style={{ flexGrow: Math.max(a.pct, 0.5) }} />
        <span class="seg c1" style={{ flexGrow: Math.max(b.pct, 0.5) }} />
      </div>
    </div>
  )
}

function Bars({ data }: { data: Row[] }) {
  const sorted = [...data].sort((x, y) => y.votes - x.votes)
  return (
    <ul class="bars">
      {sorted.map((d) => (
        <li class={d.mine ? 'mine' : ''}>
          <div class="bar-head"><span>{loc(d.label)} {d.mine && <Mine />}</span><b>{d.pct}%</b></div>
          <div class="bar-track"><span class="bar-fill" style={{ width: `${d.pct}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

function Histogram({ data }: { data: Row[] }) {
  const total = data.reduce((a, d) => a + d.votes, 0)
  const mean = data.reduce((a, d) => a + Number(d.label.ru) * d.votes, 0) / (total || 1)
  const max = Math.max(...data.map((d) => d.pct), 1)
  const first = Number(data[0].label.ru), last = Number(data[data.length - 1].label.ru)
  const meanPos = ((mean - first) / (last - first || 1)) * (1 - 1 / data.length) + 0.5 / data.length
  return (
    <div class="hist">
      <div class="hist-cols">
        {data.map((d) => (
          <div class={`hist-col ${d.mine ? 'mine' : ''}`}>
            <span class="hist-pct">{d.pct}%</span>
            <span class="hist-fill" style={{ height: `${(d.pct / max) * 100}px` }} />
          </div>
        ))}
        <span class="hist-mean" style={{ left: `${meanPos * 100}%` }}>
          <span>{t('average')} {mean.toLocaleString(LOCALE[lang.value], { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
        </span>
      </div>
      <div class="hist-axis">{data.map((d) => <span class={d.mine ? 'mine' : ''}>{loc(d.label)}</span>)}</div>
    </div>
  )
}
