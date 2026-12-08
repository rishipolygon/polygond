import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Database, Eye, EyeOff, Fuel, Landmark, MailCheck, Percent, SlidersHorizontal } from 'lucide-react'
import { useAuth } from './auth.jsx'
import Mark from '../components/Mark.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { playLaunch, bindUiSounds } from './sound.js'
import ProfileFields from './ProfileFields.jsx'
import Consent from './Consent.jsx'
import { LEGAL_VERSION } from '../lib/legal.js'
import { friendlyAuthError } from './profile.js'

const PITCH = [
  { icon: Fuel, t: 'Prices and spreads', d: 'Crude, products and gas' },
  { icon: Landmark, t: 'Macro', d: 'FX, rates and sentiment' },
  { icon: Database, t: 'Balances', d: 'Stocks, imports and exports' },
  { icon: Percent, t: 'Market odds', d: 'Kalshi and Polymarket' },
  { icon: SlidersHorizontal, t: 'Your dashboard', d: 'Built from the topics you pick' },
]

export const ARRIVE_KEY = 'pi-arrive'
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// mode: signin | signup | link | reset | newpass
export default function Login() {
  const auth = useAuth()
  const nav = useNavigate()
  useEffect(() => bindUiSounds(document.body), [])
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('reset') ? 'newpass' : params.get('mode') === 'signup' ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [launch, setLaunch] = useState(null) // null | 'pending' | 'go'
  const [msg, setMsg] = useState(null) // { kind: 'ok' | 'err', text }
  const [step, setStep] = useState(1) // sign-up: 1 = email and password, 2 = about you
  const [prof, setProf] = useState({ first_name: '', last_name: '', role: '', company: '', phone: '', industry: '', heard_from: '' })
  const setP = (k, v) => setProf((p) => ({ ...p, [k]: v }))
  const [consent, setConsent] = useState({ terms: false, marketing: false })
  const [show, setShow] = useState(false) // show the password as text
  const [caps, setCaps] = useState(false) // Caps Lock is on while typing the password
  const [sent, setSent] = useState(null) // { title, text } after an email was sent
  const [moved, setMoved] = useState(false) // the user changed screen: focus the first field
  const switchMode = (m) => { setMode(m); setStep(1); setMsg(null); setSent(null); setShow(false); setMoved(true) }
  const edit = (fn) => (e) => { fn(e.target.value); if (msg?.kind === 'err') setMsg(null) }
  const capsCheck = (e) => setCaps(Boolean(e.getModifierState?.('CapsLock')))

  // Escape leaves the link, reset and "check your inbox" screens.
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape' && (sent || mode === 'link' || mode === 'reset')) switchMode('signin') }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  })

  if (auth.user && mode !== 'newpass' && !launch && !sent) return <Navigate to="/intel" replace />

  // The launch: sound, a green wave from the button, then the terminal.
  function go() {
    setLaunch('go')
    playLaunch()
    sessionStorage.setItem(ARRIVE_KEY, '1')
    setTimeout(() => nav('/intel', { replace: true }), reduced() ? 0 : 950)
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      if (mode === 'signin') { setLaunch('pending'); await auth.signIn(email, password); go(); return }
      if (mode === 'signup' && step === 1) { setStep(2); setMoved(true); return }
      if (mode === 'signup') {
        setLaunch('pending')
        const clean = Object.fromEntries(Object.entries(prof).map(([k, v]) => [k, v.trim()]))
        if (clean.role === 'Student') clean.company = ''
        const now = new Date().toISOString()
        const data = await auth.signUp(email, password, { ...clean, signed_up_at: now, terms_version: LEGAL_VERSION, terms_accepted_at: now, marketing_opt_in: consent.marketing })
        if (data.session) { go(); return }
        setLaunch(null)
        setSent({ title: 'Confirm your email', text: 'Open the link in it to finish creating your account.' })
      }
      if (mode === 'link') { await auth.magicLink(email); setSent({ title: 'Check your inbox', text: 'Open the link in it to sign in. The link works once.' }) }
      if (mode === 'reset') { await auth.resetPassword(email); setSent({ title: 'Check your inbox', text: 'Open the link in it to choose a new password.' }) }
      if (mode === 'newpass') { setLaunch('pending'); await auth.updatePassword(password); go() }
    } catch (err) {
      setLaunch(null)
      setMsg({ kind: 'err', text: friendlyAuthError(err) })
    } finally {
      setBusy(false)
    }
  }

  const titles = {
    signin: ['Welcome back', 'Sign in to open your terminal.'],
    signup: ['Create your account', 'Free during early access.'],
    link: ['Sign in with a link', 'We email you a one-time link.'],
    reset: ['Reset your password', 'We email you a reset link.'],
    newpass: ['Choose a new password', 'Use at least 8 characters.'],
  }
  const about = mode === 'signup' && step === 2
  const needsPassword = !about && (mode === 'signin' || mode === 'signup' || mode === 'newpass')
  const needsEmail = !about && mode !== 'newpass'
  const back = mode === 'link' || mode === 'reset' ? ['Cancel', () => switchMode('signin')]
    : about ? ['Back', () => { setStep(1); setMsg(null); setMoved(true) }]
    : mode === 'newpass' ? ['Cancel', async () => { await auth.signOut(); switchMode('signin') }]
    : null
  const label = { signin: 'Sign in', signup: step === 1 ? 'Continue' : 'Create account', link: 'Send link', reset: 'Send reset link', newpass: 'Save password' }[mode]

  return (
    <div className={`ix-theme iv lg${launch === 'go' ? ' lg-go' : ''}`}>
      <div className="iv-bg" aria-hidden="true"><span className="au-blob au-blob-1" /><span className="au-blob au-blob-3" /></div>

      <header className="au-nav-wrap iv-nav-wrap">
        <nav className="au-nav iv-nav lg-nav" aria-label="Polygon Intel">
          <Link to="/polygon-intel" className="au-brand iv-brand"><Mark size={22} /><span>Polygon</span><b>Intel</b></Link>
          <div className="au-nav-end iv-nav-end">
            <Link to="/" className="lg-back"><ArrowLeft size={15} /> polygond.com</Link>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main className="lg-main">
        <section className="lg-pitch" aria-label="What is inside">
          <span className="au-badge lg-r lg-d0"><span className="au-badge-hot">Polygon Intel</span><i /><span className="au-badge-dim"><b />Early access</span></span>
          <h1 className="lg-r lg-d1">Market intelligence on one screen</h1>
          <p className="lg-r lg-d2">Prices, rates, FX, balances and market odds, in a terminal built from the topics you follow.</p>
          <ul className="lg-feats">
            {PITCH.map(({ icon: Icon, t, d }, i) => (
              <li key={t} className="lg-r" style={{ animationDelay: `${0.28 + i * 0.06}s` }}>
                <span className="lg-ico"><Icon size={17} /></span>
                <span><b>{t}</b><small>{d}</small></span>
              </li>
            ))}
          </ul>
        </section>

        <form className="au-card lg-card lg-r lg-d1" onSubmit={submit}>
          {!sent && <>
            <span className="lg-card-mark"><Mark size={24} /></span>
            {mode === 'signup' && <span className="lg-steps"><i className="on" /><i className={step === 2 ? 'on' : ''} />Step {step} of 2</span>}
            <h2>{about ? 'Tell us about you' : titles[mode][0]}</h2>
            <p className="lg-sub">{about ? 'This helps us build the right markets for you.' : titles[mode][1]}</p>
          </>}

          {sent ? (
            <div className="lg-sent" role="status">
              <span className="lg-sent-ico"><MailCheck size={26} /></span>
              <h2>{sent.title}</h2>
              <p>We sent an email to <b>{email}</b>. {sent.text}</p>
              <p className="lg-sent-tip">Not there after a minute? Check your spam folder.</p>
              <button type="button" className="lg-btn" onClick={() => switchMode('signin')} autoFocus><ArrowLeft size={17} /><span>Back to sign in</span></button>
              <div className="lg-alt lg-alt-c">
                <button type="button" onClick={() => { setSent(null); setMoved(true) }}>Use a different email</button>
              </div>
            </div>
          ) : !auth.configured ? (
            <div className="lg-notice">
              <p>Sign-in is not switched on yet. Polygon Intel opens to early users soon.</p>
              {import.meta.env.DEV && <button type="button" className="lg-btn lg-btn-ghost" onClick={() => { auth.preview(); go() }}>Preview the terminal (local only)</button>}
            </div>
          ) : (
            <>
              {needsEmail && (
                <label className="lg-field">
                  <span>Email</span>
                  <input key={mode} type="email" required autoComplete="email" autoFocus={moved} value={email} onChange={edit(setEmail)} placeholder="you@company.com" />
                </label>
              )}
              {about && <ProfileFields v={prof} set={setP} />}
              {about && <Consent v={consent} set={(k, x) => setConsent((p) => ({ ...p, [k]: x }))} />}
              {needsPassword && (
                <div className="lg-field">
                  <label htmlFor="lg-pw">{mode === 'newpass' ? 'New password' : 'Password'}{mode === 'signin' && <button type="button" className="lg-forgot" onClick={() => switchMode('reset')}>Forgot password?</button>}</label>
                  <span className="lg-pw">
                    <input id="lg-pw" type={show ? 'text' : 'password'} required minLength={8} autoFocus={moved && mode === 'newpass'}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={edit(setPassword)}
                      onKeyUp={capsCheck} onKeyDown={capsCheck} onBlur={() => setCaps(false)}
                      placeholder={mode === 'signin' ? 'Your password' : 'At least 8 characters'} />
                    <button type="button" className="lg-eye" onClick={() => setShow((x) => !x)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} title={show ? 'Hide password' : 'Show password'}>
                      {show ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                  {caps && <small className="lg-caps">Caps Lock is on</small>}
                </div>
              )}
              {msg && <p className={`lg-msg lg-msg-${msg.kind}`} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
              <div className={back ? 'lg-actions' : 'lg-actions one'}>
                {back && <button type="button" className="lg-btn lg-btn-ghost" onClick={back[1]} disabled={busy}>{back[0] === 'Back' && <ArrowLeft size={16} />}{back[0]}</button>}
                <button className="lg-btn" type="submit" disabled={busy || launch === 'go'}>
                  <span>{busy ? 'Working…' : label}</span>{!busy && <ArrowRight size={17} />}
                  {launch === 'go' && <i className="lg-wave" aria-hidden="true" />}
                </button>
              </div>
              {import.meta.env.DEV && mode === 'signin' && (
                <button type="button" className="lg-btn lg-btn-ghost" onClick={() => { auth.preview(); go() }}>Preview the terminal (local only)</button>
              )}
              {mode === 'signin' && (
                <div className="lg-alt lg-alt-c"><button type="button" onClick={() => switchMode('link')}>Sign in with an email link instead</button></div>
              )}
              <div className="lg-sep" />
              <p className="lg-switch">
                {mode === 'signup'
                  ? <>Have an account? <button type="button" onClick={() => switchMode('signin')}>Sign in</button></>
                  : <>New to Polygon Intel? <button type="button" onClick={() => switchMode('signup')}>Create an account</button></>}
              </p>
            </>
          )}
          <p className="lg-fine">For information only. Not investment advice. <Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · <Link to="/disclaimer">Disclaimer</Link></p>
        </form>
      </main>

      {launch === 'go' && (
        <div className="lg-launch" aria-hidden="true">
          <span className="lg-launch-mark"><Mark size={72} /></span>
        </div>
      )}
    </div>
  )
}
