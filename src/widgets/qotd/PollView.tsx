import { useEffect, useState } from 'preact/hooks'
import { user, type Poll } from '../../lib/backend'
import { formatDay, loc, t } from '../../lib/i18n'
import { openSignIn } from '../../shell/SignIn'
import { ResultChart } from './charts'
import { loadResults, results, vote } from './store'
import { track } from '../../lib/track'

/** One poll: the answer buttons if you can still vote, otherwise the results chart. */
export function PollView({ poll, compact = false }: { poll: Poll; compact?: boolean }) {
  const canSee = poll.total != null
  const res = results.value[poll.id]
  const [busy, setBusy] = useState<number | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => { if (canSee && !res) loadResults(poll.id).catch(() => {}) }, [poll.id, canSee, res])
  useEffect(() => { if (res) track('result_viewed', { poll_id: poll.id, open: poll.isOpen }, { app_id: 'qotd' }) }, [poll.id, !!res])

  const choose = async (optionId: number) => {
    if (!user.value) return openSignIn()
    setBusy(optionId); setErr(null)
    try { await vote(poll, optionId) } catch (e) { setErr((e as Error).message) } finally { setBusy(null) }
  }

  return (
    <article class={`poll ${compact ? 'compact' : ''}`}>
      <header class="poll-head">
        <span class="eyebrow">{poll.isOpen ? t('today') : formatDay(poll.publishOn)}</span>
        {!poll.isOpen && <span class="pill">{t('closed')}</span>}
      </header>
      <h2 class="poll-q">{loc(poll.question)}</h2>

      {poll.isOpen && poll.myOptionId == null ? (
        <>
          <div class={`answers kind-${poll.kind}`}>
            {poll.options.map((o) => (
              <button class="answer" disabled={busy != null} aria-busy={busy === o.id} onClick={() => choose(o.id)}>
                {loc(o.label)}
              </button>
            ))}
          </div>
          <p class="muted small">{user.value ? t('answerToSee') : t('signInToVote')}</p>
        </>
      ) : canSee ? (
        res ? <ResultChart poll={poll} results={res} /> : <div class="chart skeleton" />
      ) : null}

      {!poll.isOpen && poll.myOptionId == null && <p class="muted small">{t('notVoted')}</p>}
      {err && <p class="error small" role="alert">{t('error')}: {err}</p>}
    </article>
  )
}
