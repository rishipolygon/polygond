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
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Topics the user follows: kept on the Supabase account (a local copy for the preview session).
  const interests = user?.user_metadata?.interests ?? (user?.preview ? localInterests() : null)

  const value = useMemo(() => ({
    user,
    interests,
    async saveInterests(list) {
      localStorage.setItem(INTERESTS_KEY, JSON.stringify(list))
      if (supabase && user && !user.preview) {
        const { data, error } = await supabase.auth.updateUser({ data: { interests: list } })
        if (error) throw error
        setUser(data.user)
      } else {
        setUser((u) => (u ? { ...u, user_metadata: { ...(u.user_metadata || {}), interests: list } } : u))
      }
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
      if (supabase && user && !user.preview) {
        const { data, error } = await supabase.auth.updateUser({ data: meta })
        if (error) throw error
        setUser(data.user)
      } else {
        setUser((u) => (u ? { ...u, user_metadata: { ...(u.user_metadata || {}), ...meta } } : u))
      }
    },
    async updatePassword(password) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut()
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
