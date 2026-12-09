import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY, intelConfigured } from './config.js'

export const supabase = intelConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } })
  : null

const AuthContext = createContext(null)
const PREVIEW_KEY = 'pi-preview'
const INTERESTS_KEY = 'pi-interests'
const localInterests = () => { try { return JSON.parse(localStorage.getItem(INTERESTS_KEY)) } catch { return null } }

// Holds the signed-in user. In local development, when Supabase is not set up
// yet, a "preview" session lets you see the terminal without an account.
// Profile and topic changes made while the sign-in session had lapsed: kept on
// this device and written to the account at the next sign-in.
const PENDING_KEY = 'pi-pending-meta'
// Stored with the id of the user who made the change, so it can only ever land on that account.
const pending = (uid) => { try { const p = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); return p && p.uid === uid ? p.meta : null } catch { return null } }

// Write user metadata to the account. If the session has lapsed ("Auth session
// missing"), refresh it once; failing that, keep the change locally and sync later.
async function writeMeta(meta, uid) {
  let { data: { session } } = await supabase.auth.getSession()
  if (!session) ({ data: { session } } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } })))
  if (session) {
    const { data, error } = await supabase.auth.updateUser({ data: meta })
    if (!error) return { user: data.user, synced: true }
    if (!/session/i.test(error.message || '')) throw error
  }
  if (uid) localStorage.setItem(PENDING_KEY, JSON.stringify({ uid, meta: { ...(pending(uid) || {}), ...meta } }))
  return { user: null, synced: false }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!supabase)

  useEffect(() => {
    // Local development only: a preview session, with or without Supabase.
    if (import.meta.env.DEV && sessionStorage.getItem(PREVIEW_KEY)) {
      setUser({ email: 'preview@localhost', preview: true })
      setReady(true)
      return
    }
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
      // push changes saved while signed out (after the auth callback, not inside it)
      const p = session ? pending(session.user.id) : null
      if (session && p) setTimeout(async () => {
        const { data, error } = await supabase.auth.updateUser({ data: p })
        if (!error) { localStorage.removeItem(PENDING_KEY); setUser(data.user) }
      }, 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Topics the user follows: kept on the Supabase account (a local copy for the preview session).
  const interests = user?.user_metadata?.interests ?? (user?.preview ? localInterests() : null)

  const value = useMemo(() => ({
    user,
    interests,
    async saveInterests(list) {
      localStorage.setItem(INTERESTS_KEY, JSON.stringify(list))
      const local = () => setUser((u) => (u ? { ...u, user_metadata: { ...(u.user_metadata || {}), interests: list } } : u))
      if (supabase && user && !user.preview) {
        const r = await writeMeta({ interests: list }, user.id)
        if (r.synced) setUser(r.user); else local()
      } else local()
    },
    ready,
    configured: Boolean(supabase),
    redirectTo: () => `${window.location.origin}/intel`,
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    async signUp(email, password, meta = {}) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: `${window.location.origin}/intel` } })
      if (error) throw error
      return data
    },
    async magicLink(email) {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/intel` } })
      if (error) throw error
    },
    async resetPassword(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/intel/login?reset=1` })
      if (error) throw error
    },
    async updateProfile(meta) {
      const local = () => setUser((u) => (u ? { ...u, user_metadata: { ...(u.user_metadata || {}), ...meta } } : u))
      if (supabase && user && !user.preview) {
        const r = await writeMeta(meta, user.id)
        if (r.synced) setUser(r.user); else local()
      } else local()
    },
    async updatePassword(password) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw new Error(/session missing/i.test(error.message) ? 'Your reset link has expired. Ask for a new one from the sign-in page.' : error.message)
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut()
      // nothing of this user stays on the device for the next person
      localStorage.removeItem(PENDING_KEY); localStorage.removeItem(INTERESTS_KEY)
      sessionStorage.removeItem(PREVIEW_KEY)
      setUser(null)
    },
    preview() {
      if (!import.meta.env.DEV) return
      sessionStorage.setItem(PREVIEW_KEY, '1')
      setUser({ email: 'preview@localhost', preview: true })
    },
  }), [user, ready, interests])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
