import type { Localized } from '../i18n'

/** Ranked: user < power < admin < owner (same order as the database enum). */
export const ROLES = ['user', 'power', 'admin', 'owner'] as const
export type Role = (typeof ROLES)[number]
export const atLeast = (r: Role, min: Role) => ROLES.indexOf(r) >= ROLES.indexOf(min)

export type User = { id: string; name: string; email?: string; avatarUrl?: string }

export type PollKind = 'yes_no' | 'choice' | 'scale'
export type PollOption = { id: number; label: Localized; position: number }
export type Poll = {
  id: number
  question: Localized
  kind: PollKind
  publishOn: string // YYYY-MM-DD (Bishkek date)
  isOpen: boolean
  myOptionId: number | null
  total: number | null // null = hidden (not voted yet and still open)
  options: PollOption[]
}
export type Result = { optionId: number; votes: number }

/** Everything the app needs from a backend. Supabase in production, a local fake in demo mode. */
export interface Backend {
  mode: 'supabase' | 'demo'
  setPassword?(password: string): Promise<void>
  currentUser(): Promise<User | null>
  onAuthChange(cb: (u: User | null) => void): () => void
  signInWithGoogle(): Promise<void>
  signInWithApple(): Promise<void>
  sendEmailCode(email: string): Promise<{ demoCode?: string }>
  verifyEmailCode(email: string, code: string): Promise<void>
  signOut(): Promise<void>
  /** The signed-in user's role, for showing staff tools. The database enforces it regardless. */
  myRole(): Promise<Role>

  /** Published polls, newest first. `before` = load older than this date. */
  pollFeed(limit: number, before?: string): Promise<Poll[]>
  /** Counts per option; an empty array means "not allowed to see yet". */
  pollResults(pollId: number): Promise<Result[]>
  vote(pollId: number, optionId: number): Promise<void>

  /** Rows of the `widgets` table visible to this user; null = no registry (use the built-in list). */
  widgetRegistry(): Promise<import('../../widgets/types').RegistryRow[] | null>

  /** Store analytics events (insert-only). keepalive: also when the page is closing. */
  recordEvents(rows: object[], opts?: { keepalive?: boolean }): Promise<void>
}
