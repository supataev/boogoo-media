import { useEffect } from 'preact/hooks'
import { t } from '../../lib/i18n'
import { navigate } from '../../lib/router'
import { PollView } from './PollView'
import { feed, loadFeed } from './store'

/** Home-screen card: today's question, answerable right there. */
export default function QotdCard() {
  useEffect(() => { if (!feed.value) loadFeed() }, [])
  const today = feed.value?.[0]?.isOpen ? feed.value[0] : null
  if (!feed.value) return <div class="poll skeleton" />
  if (!today) return null
  return (
    <div class="home-card">
      <PollView poll={today} compact />
      <button class="link" onClick={() => navigate('/w/qotd')}>{t('past')} →</button>
    </div>
  )
}
