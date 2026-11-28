import { useEffect } from 'preact/hooks'
import { formatDay, loc, t, votesLabel } from '../../lib/i18n'
import { navigate } from '../../lib/router'
import { PollView } from './PollView'
import { feed, feedError, hasMore, loadFeed, loadMore } from './store'

/** /w/qotd = today + past list; /w/qotd/<id> = one past poll. */
export default function QotdWidget({ subpath }: { subpath: string }) {
  useEffect(() => { loadFeed() }, [])

  if (feedError.value) return <ErrorBox />
  if (!feed.value) return <div class="poll skeleton tall" />

  const id = Number(subpath.split('/')[0])
  if (id) {
    const p = feed.value.find((x) => x.id === id)
    return p ? <PollView poll={p} /> : <p class="muted">{t('noPoll')}</p>
  }

  const [first, ...rest] = feed.value
  const today = first?.isOpen ? first : null
  const past = today ? rest : feed.value

  return (
    <>
      {today ? <PollView poll={today} /> : <p class="poll muted">{t('noPoll')}</p>}
      {past.length > 0 && (
        <section class="past">
          <h3 class="section-title">{t('past')}</h3>
          <ul class="past-list">
            {past.map((p) => {
              const my = p.options.find((o) => o.id === p.myOptionId)
              return (
                <li>
                  <a href={`/w/qotd/${p.id}`} onClick={(e) => { e.preventDefault(); navigate(`/w/qotd/${p.id}`) }}>
                    <span class="eyebrow">{formatDay(p.publishOn)}</span>
                    <span class="past-q">{loc(p.question)}</span>
                    <span class="muted small">
                      {my ? `${t('yourAnswer')}: ${loc(my.label)}` : t('notVoted')}
                      {p.total != null && ` · ${votesLabel(p.total)}`}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
          {hasMore.value && <button class="ghost" onClick={loadMore}>{t('loadMore')}</button>}
        </section>
      )}
    </>
  )
}

function ErrorBox() {
  return (
    <div class="poll">
      <p class="error">{t('error')}: {feedError.value}</p>
      <button class="ghost" onClick={loadFeed}>{t('retry')}</button>
    </div>
  )
}
