// User profile: stored as Supabase user metadata (visible in the Supabase
// dashboard under Authentication, Users). The same fields feed sign-up and
// the Profile panel.
export const INDUSTRIES = [
  'Oil and gas producer', 'Midstream and pipelines', 'Refining and marketing', 'Power and utilities',
  'Trading and marketing', 'Banking and investment', 'Consulting and advisory', 'Government and regulator',
  'Technology', 'Academic and research', 'Other',
]
export const HEARD = ['LinkedIn', 'A colleague or friend', 'Polygon research notes', 'Search engine', 'Event or conference', 'News or newsletter', 'Other']
export const ROLES = ['Analyst', 'Trader or marketer', 'Executive', 'Portfolio manager', 'Engineer', 'Consultant', 'Student', 'Other']
export const COLORS = ['#16a34a', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ef4444', '#14b8a6', '#ec4899', '#64748b']

export const REQUIRED = ['first_name', 'last_name', 'company', 'phone', 'industry', 'heard_from']

export function profileOf(user) {
  const m = user?.user_metadata || {}
  return {
    first_name: m.first_name || '', last_name: m.last_name || '', company: m.company || '', phone: m.phone || '',
    industry: m.industry || '', heard_from: m.heard_from || '', job_title: m.job_title || '', role: m.role || '',
    color: m.color || COLORS[0],
  }
}

export const profileDone = (user) => {
  if (user?.preview) return true
  const m = user?.user_metadata || {}
  return REQUIRED.filter((k) => !(k === 'company' && m.role === 'Student')).every((k) => String(m[k] || '').trim())
}

export function displayName(user) {
  const p = profileOf(user)
  if (p.first_name) return p.first_name
  const h = (user?.email || '').split('@')[0].split(/[._-]/)[0]
  return h ? h[0].toUpperCase() + h.slice(1) : ''
}

export function initials(user) {
  const p = profileOf(user)
  const s = `${p.first_name[0] || ''}${p.last_name[0] || ''}`
  return (s || (user?.email || '?')[0]).toUpperCase()
}

// Supabase error text, rewritten for people.
export function friendlyAuthError(e) {
  const m = String(e?.message || e || '').toLowerCase()
  if (m.includes('rate limit') || m.includes('too many') || e?.status === 429)
    return 'Too many sign-in emails were sent in the last hour. Wait a few minutes and try again. If you already have an account, sign in with your password.'
  if (m.includes('already registered') || m.includes('already exists')) return 'An account with this email already exists. Sign in, or reset your password.'
  if (m.includes('invalid login') || m.includes('invalid credentials')) return 'The email or password is not correct.'
  if (m.includes('email not confirmed')) return 'Confirm your email first. Open the link we sent to your inbox.'
  if (m.includes('password') && m.includes('characters')) return 'Use a password with at least 8 characters.'
  if (m.includes('network') || m.includes('fetch')) return 'We could not reach the server. Check your connection and try again.'
  return e?.message || 'Something went wrong. Try again.'
}
