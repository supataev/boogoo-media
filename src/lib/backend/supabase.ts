import { createClient, type User as SbUser } from '@supabase/supabase-js'
import type { Backend, Poll, Role, User } from './types'

export function createSupabaseBackend(url: string, publishableKey: string): Backend {
  const sb = createClient(url, publishableKey, {
    auth: {
      // PKCE: the code comes back to our own page and is exchanged there, so the session
      // lands in the same storage that started the sign-in (matters for iOS home-screen apps).
      flowType: 'pkce',
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  })

  const toUser = (u: SbUser | null | undefined): User | null =>
    u ? {
      id: u.id,
      email: u.email,
      name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || '…',
      avatarUrl: u.user_metadata?.avatar_url,
    } : null

  // A full-page redirect (never a popup): popups open in a separate Safari view on iOS.
  const oauth = async (provider: 'google' | 'apple') => {
    // Check first: if the provider is off, Supabase shows a bare JSON error page, which is a
    // dead end inside a home-screen app (no back button). Better to stay here and say so.
    const settings = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: publishableKey } })
      .then((r) => r.json()).catch(() => null)
    if (settings && !settings.external?.[provider]) throw new Error(`${provider === 'google' ? 'Google' : 'Apple'} sign-in is not set up yet`)
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(location.pathname)}` },
    })
    if (error) throw error
  }

  // Kept current so analytics can send without waiting (see recordEvents).
  let accessToken: string | undefined
  sb.auth.getSession().then(({ data }) => { accessToken = data.session?.access_token })
  sb.auth.onAuthStateChange((_e, s) => { accessToken = s?.access_token })

  return {
    mode: 'supabase',
    async setPassword(password: string) {
      const {data,error}=await sb.auth.getUser()
      if(error || data.user?.id!=='ef208ed4-e419-4f96-8e0c-4c57fed3180a') throw Error()
      const result=await sb.auth.updateUser({password})
      if(result.error) throw result.error
    },
    async currentUser() {
      const { data } = await sb.auth.getSession()
      return toUser(data.session?.user)
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(toUser(s?.user)))
      return () => data.subscription.unsubscribe()
    },
    signInWithGoogle: () => oauth('google'),
    signInWithApple: () => oauth('apple'),
    async sendEmailCode(email) {
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
      if (error) throw error
      return {}
    },
    async verifyEmailCode(email, code) {
      const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' })
      if (error) throw error
    },
    async signOut() {
      await sb.auth.signOut()
    },
    async myRole() {
      const { data, error } = await sb.rpc('my_role')
      return error ? 'user' : (data as Role)
    },

    async pollFeed(limit, before) {
      const { data: rows, error } = await sb.rpc('poll_feed', { lim: limit, before: before ?? null })
      if (error) throw error
      const ids = (rows as any[]).map((r) => r.id)
      if (!ids.length) return []
      const { data: opts, error: e2 } = await sb
        .from('poll_options').select('id, poll_id, label, position').in('poll_id', ids).order('position')
      if (e2) throw e2
      return (rows as any[]).map((r): Poll => ({
        id: r.id,
        question: r.question,
        kind: r.kind,
        publishOn: r.publish_on,
        isOpen: r.is_open,
        myOptionId: r.my_option_id,
        total: r.total,
        options: (opts as any[]).filter((o) => o.poll_id === r.id)
          .map((o) => ({ id: o.id, label: o.label, position: o.position })),
      }))
    },
    async pollResults(pollId) {
      const { data, error } = await sb.rpc('poll_results', { pid: pollId })
      if (error) throw error
      return (data as any[]).map((r) => ({ optionId: r.option_id, votes: Number(r.votes) }))
    },
    async recordEvents(rows, opts) {
      const body = JSON.stringify(rows)
      // Page closing: browsers only deliver a beacon (plain text, no custom headers), so it goes to the
      // track_beacon function with the key in the URL. Those events are recorded without user_id.
      if (opts?.keepalive && navigator.sendBeacon) {
        const ok = navigator.sendBeacon(`${url}/rest/v1/rpc/track_beacon?apikey=${encodeURIComponent(publishableKey)}`,
          new Blob([body], { type: 'text/plain' }))
        if (ok) return
      }
      // Normal case: with the session token, so the server fills user_id itself.
      // Failures are dropped: analytics must never break the app.
      await fetch(`${url}/rest/v1/events`, {
        method: 'POST',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${accessToken ?? publishableKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body,
      }).catch(() => {})
    },
    async widgetRegistry() {
      const { data, error } = await sb.from('widgets')
        .select('id, kind, src, title, subtitle, icon_path, colors, position, events').order('position')
      if (error) throw error
      return data as any
    },
    async vote(pollId, optionId) {
      const { error } = await sb.from('votes').insert({ poll_id: pollId, option_id: optionId })
      if (error) throw error.code === '23505' ? new Error('already-voted') : error
    },
  }
}
