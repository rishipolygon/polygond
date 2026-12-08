import { useState } from 'react'
import { Navigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import IntelMark from './IntelMark.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'

// mode: signin | signup | link | reset | newpass
export default function Login() {
  const auth = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('reset') ? 'newpass' : params.get('mode') === 'signup' ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null) // { kind: 'ok' | 'err', text }

  if (auth.user && mode !== 'newpass') return <Navigate to="/intel" replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      if (mode === 'signin') await auth.signIn(email, password)
      if (mode === 'signup') {
        const data = await auth.signUp(email, password)
        if (!data.session) setMsg({ kind: 'ok', text: 'Check your inbox and confirm your email to finish.' })
      }
      if (mode === 'link') { await auth.magicLink(email); setMsg({ kind: 'ok', text: 'We sent a sign-in link to your email.' }) }
      if (mode === 'reset') { await auth.resetPassword(email); setMsg({ kind: 'ok', text: 'We sent a reset link to your email.' }) }
      if (mode === 'newpass') { await auth.updatePassword(password); setMsg({ kind: 'ok', text: 'Password changed.' }); setMode('signin') }
    } catch (err) {
      setMsg({ kind: 'err', text: err?.message || 'Something went wrong. Try again.' })
    } finally {
      setBusy(false)
    }
  }

  const titles = {
    signin: 'Sign in',
    signup: 'Create your account',
    link: 'Sign in with an email link',
    reset: 'Reset your password',
    newpass: 'Choose a new password',
  }
  const needsPassword = mode === 'signin' || mode === 'signup' || mode === 'newpass'
  const needsEmail = mode !== 'newpass'

  return (
    <div className="pi-login">
      <div className="pi-login-side" aria-hidden="true">
        <div className="pi-login-grid" />
        <div className="pi-login-pitch">
          <IntelMark />
          <h2>Market intelligence on one screen.</h2>
          <ul>
            <li><span>Crude · products · gas</span><b>prices and spreads</b></li>
            <li><span>FX · interest rates</span><b>macro</b></li>
            <li><span>Stocks · imports · exports</span><b>balances</b></li>
            <li><span>Kalshi · Polymarket</span><b>market odds</b></li>
            <li><span>Your topics</span><b>your dashboard</b></li>
          </ul>
          <p>Phase 1 is live. More markets are on the way.</p>
        </div>
      </div>

      <div className="pi-login-main">
        <div className="pi-login-tools"><Link to="/" className="pi-back">← polygond.com</Link><ThemeToggle /></div>
        <form className="pi-login-card" onSubmit={submit}>
          <IntelMark small />
          <h1>{titles[mode]}</h1>

          {!auth.configured ? (
            <div className="pi-notice">
              <p>Sign-in is not switched on yet. Polygon Intel opens to early users soon.</p>
              {import.meta.env.DEV && (
                <button type="button" className="pi-btn pi-btn-ghost" onClick={auth.preview}>Preview the terminal (local only)</button>
              )}
            </div>
          ) : (
            <>
              {needsEmail && (
                <label className="pi-field">
                  <span>Work email</span>
                  <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
                </label>
              )}
              {needsPassword && (
                <label className="pi-field">
                  <span>{mode === 'newpass' ? 'New password' : 'Password'}</span>
                  <input type="password" required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
                </label>
              )}
              <button className="pi-btn" type="submit" disabled={busy}>
                {busy ? 'Working…' : { signin: 'Sign in', signup: 'Create account', link: 'Send link', reset: 'Send reset link', newpass: 'Save password' }[mode]}
              </button>
              {msg && <p className={`pi-msg pi-msg-${msg.kind}`} role="status">{msg.text}</p>}
              <div className="pi-alt">
                {mode === 'signin' && <>
                  <button type="button" onClick={() => setMode('link')}>Email me a sign-in link</button>
                  <button type="button" onClick={() => setMode('reset')}>Forgot password?</button>
                </>}
                {mode !== 'signin' && <button type="button" onClick={() => setMode('signin')}>Back to sign in</button>}
              </div>
              <p className="pi-switch">
                {mode === 'signup'
                  ? <>Have an account? <button type="button" onClick={() => setMode('signin')}>Sign in</button></>
                  : <>New to Polygon Intel? <button type="button" onClick={() => setMode('signup')}>Create an account</button></>}
              </p>
            </>
          )}
          <p className="pi-fine">For information only. Not investment advice.</p>
        </form>
      </div>
    </div>
  )
}
