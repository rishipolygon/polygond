// Polygon Intel sign-in (Supabase Auth).
//
// Create a free project at supabase.com, then copy from Project Settings → API:
//   - Project URL        -> SUPABASE_URL
//   - anon public key    -> SUPABASE_ANON_KEY
// Both are public by design (the anon key only allows what your row-level
// security rules allow), so they are safe to commit. Never put the
// service_role key here.
//
// In Supabase → Authentication → URL Configuration, set the Site URL to
// https://polygond.com/intel and add https://polygond.com/intel/** as a redirect URL.
export const SUPABASE_URL = 'https://venmgzpmfitxsqzmfslg.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_q64cLbnWT3mrE-EIJfdlRA_ml6cfNf1'

export const intelConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
