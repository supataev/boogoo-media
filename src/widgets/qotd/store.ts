import { signal } from '@preact/signals'
import { backend, user, type Poll, type Result } from '../../lib/backend'
import { bus } from '../../lib/bus'
import { track } from '../../lib/track'
import manifest from './manifest'

export const PAGE = 15
export const feed = signal<Poll[] | null>(null)
export const feedError = signal<string | null>(null)
export const hasMore = signal(true)
export const results = signal<Record<number, Result[]>>({})

export async function loadFeed() {
  feedError.value = null
  try {
    const list = await backend.pollFeed(PAGE)
    feed.value = list
    hasMore.value = list.length === PAGE
  } catch (e) {
    feedError.value = String((e as Error).message || e)
  }
}

export async function loadMore() {
  const cur = feed.value ?? []
  const more = await backend.pollFeed(PAGE, cur[cur.length - 1]?.publishOn)
  feed.value = [...cur, ...more]
  hasMore.value = more.length === PAGE
}

export async function loadResults(pollId: number) {
  const r = await backend.pollResults(pollId)
  results.value = { ...results.value, [pollId]: r }
}

export async function vote(poll: Poll, optionId: number) {
  try {
    await backend.vote(poll.id, optionId)
    bus.emit('qotd', 'qotd.voted', { pollId: poll.id }) // no answer content: other widgets only learn that a vote happened
    track('app_completed', { poll_id: poll.id, kind: poll.kind }, { app_id: 'qotd', app_version: manifest.version })
  } catch (e) {
    if ((e as Error).message !== 'already-voted') throw e // already voted elsewhere: just show the results
  }
  await loadFeed()
  await loadResults(poll.id)
}

// Signing in or out changes "my vote" and what results we may see.
let lastUser: string | null | undefined
user.subscribe((u) => {
  const id = u?.id ?? null
  if (lastUser !== undefined && id !== lastUser) { results.value = {}; if (feed.value) loadFeed() }
  lastUser = id
})
