// Demo backend: runs entirely in this browser (localStorage) with the same rules as the database:
// one vote per user per poll, results only after you vote or after the poll closes, future polls hidden.
// Used until a Supabase project exists, and for offline UI work.
import type { Backend, Poll, PollKind, Result, User } from './types'
import type { Localized } from '../i18n'

const KEY = 'bg-demo-v1'
type Seed = { q: Localized; kind: PollKind; opts: Localized[]; others: number[] }
type State = {
  user: User | null
  votes: Record<string, Record<number, number>> // userId -> pollId -> optionId
  pendingCode?: { email: string; code: string }
}

const yes = { ru: 'Да', en: 'Yes' }, no = { ru: 'Нет', en: 'No' }
// Index 0 = today, 1 = yesterday, ...; the last one is tomorrow's (hidden).
const SEEDS: Seed[] = [
  { q: { ru: 'Вы бы переехали жить на Иссык-Куль круглый год?', en: 'Would you move to Issyk-Kul all year round?' }, kind: 'yes_no', opts: [yes, no], others: [41, 14] },
  { q: { ru: 'Лучшее время года в Кыргызстане?', en: 'The best season in Kyrgyzstan?' }, kind: 'choice',
    opts: [{ ru: 'Весна', en: 'Spring' }, { ru: 'Лето', en: 'Summer' }, { ru: 'Осень', en: 'Autumn' }, { ru: 'Зима', en: 'Winter' }], others: [18, 52, 27, 9] },
  { q: { ru: 'Насколько вам нравится математика? (1–5)', en: 'How much do you like maths? (1–5)' }, kind: 'scale',
    opts: [1, 2, 3, 4, 5].map((n) => ({ ru: String(n) })), others: [6, 9, 21, 30, 19] },
  { q: { ru: 'Вы пьёте кофе по утрам?', en: 'Do you drink coffee in the morning?' }, kind: 'yes_no', opts: [yes, no], others: [63, 37] },
  { q: { ru: 'Какой виджет сделать следующим?', en: 'Which widget should come next?' }, kind: 'choice',
    opts: [{ ru: 'Игра про Иссык-Куль', en: 'Issyk-Kul game' }, { ru: 'Форум', en: 'Forum' }, { ru: 'Погода в горах', en: 'Mountain weather' }], others: [44, 23, 15] },
  { q: { ru: 'Вы были на Сон-Куле?', en: 'Have you been to Son-Kul?' }, kind: 'yes_no', opts: [yes, no], others: [2, 1] },
]
const FUTURE: Seed = { q: { ru: 'Завтрашний вопрос', en: "Tomorrow's question" }, kind: 'yes_no', opts: [yes, no], others: [0, 0] }

const bishkekToday = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10)
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)

function load(): State {
  try { return { user: null, votes: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { user: null, votes: {} } }
}
const save = (s: State) => localStorage.setItem(KEY, JSON.stringify(s))
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))

/** Polls exist "server side": ids are stable, dates are relative to today. */
function allPolls() {
  const today = bishkekToday()
  const list = SEEDS.map((s, i) => ({ seed: s, id: 1000 - i, publishOn: addDays(today, -i) }))
  list.unshift({ seed: FUTURE, id: 1001, publishOn: addDays(today, 1) })
  return list.map((p) => ({
    ...p,
    options: p.seed.opts.map((label, j) => ({ id: p.id * 10 + j, label, position: j + 1 })),
  }))
}

export function createDemoBackend(): Backend {
  const listeners = new Set<(u: User | null) => void>()
  const emit = (u: User | null) => listeners.forEach((cb) => cb(u))
  const signInAs = (u: User) => { const s = load(); s.user = u; delete s.pendingCode; save(s); emit(u) }

  const visible = () => allPolls().filter((p) => p.publishOn <= bishkekToday())
  const isOpen = (p: { publishOn: string }) => p.publishOn === bishkekToday() // closes when the next one starts
  const myVote = (pollId: number) => { const s = load(); return s.user ? s.votes[s.user.id]?.[pollId] ?? null : null }
  const counts = (pollId: number): Result[] => {
    const p = allPolls().find((x) => x.id === pollId)!
    const s = load()
    const mine = Object.values(s.votes).map((v) => v[pollId]).filter((x) => x != null)
    return p.options.map((o, j) => ({ optionId: o.id, votes: p.seed.others[j] + mine.filter((m) => m === o.id).length }))
  }
  const canSee = (p: { id: number; publishOn: string }) => myVote(p.id) != null || !isOpen(p)

  return {
    mode: 'demo',
    async currentUser() { return load().user },
    onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb) },
    async signInWithGoogle() { await wait(400); signInAs({ id: 'demo-google', name: 'Demo User', email: 'demo@example.com' }) },
    async signInWithApple() { throw new Error('Apple sign-in is not set up yet') },
    async sendEmailCode(email) {
      await wait()
      const code = String(Math.floor(100000 + Math.random() * 900000))
      const s = load(); s.pendingCode = { email, code }; save(s)
      return { demoCode: code }
    },
    async verifyEmailCode(email, code) {
      await wait()
      const s = load()
      if (!s.pendingCode || s.pendingCode.email !== email || s.pendingCode.code !== code.trim()) throw new Error('Invalid code')
      signInAs({ id: 'demo-' + email.toLowerCase(), name: email.split('@')[0], email })
    },
    async signOut() { const s = load(); s.user = null; save(s); emit(null) },
    async myRole() { return 'user' },
    async widgetRegistry() { return null },
    async recordEvents(rows) { if (import.meta.env.DEV) console.debug('[track]', rows) },

    async pollFeed(limit, before) {
      await wait(150)
      return visible().filter((p) => !before || p.publishOn < before).slice(0, limit).map((p): Poll => ({
        id: p.id, question: p.seed.q, kind: p.seed.kind, publishOn: p.publishOn,
        isOpen: isOpen(p), myOptionId: myVote(p.id), options: p.options,
        total: canSee(p) ? counts(p.id).reduce((a, r) => a + r.votes, 0) : null,
      }))
    },
    async pollResults(pollId) {
      await wait(150)
      const p = visible().find((x) => x.id === pollId)
      return p && canSee(p) ? counts(pollId) : []
    },
    async vote(pollId, optionId) {
      await wait(200)
      const s = load()
      if (!s.user) throw new Error('not-signed-in')
      const p = visible().find((x) => x.id === pollId)
      if (!p || !isOpen(p)) throw new Error('closed')
      if (!p.options.some((o) => o.id === optionId)) throw new Error('bad-option')
      const mine = (s.votes[s.user.id] ??= {})
      if (mine[pollId] != null) throw new Error('already-voted')
      mine[pollId] = optionId
      save(s)
    },
  }
}
