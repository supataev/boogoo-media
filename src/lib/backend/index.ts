import { signal } from '@preact/signals'
import { createDemoBackend } from './demo'
import { createSupabaseBackend } from './supabase'
import type { Backend, Role, User } from './types'

export type * from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Supabase when configured (.env), otherwise the in-browser demo. */
export const backend: Backend = url && key ? createSupabaseBackend(url, key) : createDemoBackend()

export const user = signal<User | null>(null)
export const role = signal<Role>('user')
export const authReady = signal(false)

const setUser = (u: User | null) => {
  user.value = u; authReady.value = true
  if (u) backend.myRole().then((r) => { role.value = r }); else role.value = 'user'
}
backend.currentUser().then(setUser)
backend.onAuthChange(setUser)
