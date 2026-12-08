import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import Consent from './Consent.jsx'
import { useScrollLock } from './useEscape.js'
import { friendlyAuthError } from './profile.js'
import { LEGAL_VERSION } from '../lib/legal.js'

// Shown to signed-in users who have not accepted the current terms
// (accounts made before the terms existed, or after a material change).
export default function TermsGate({ onAccept, onSignOut }) {
  const [v, setV] = useState({ terms: false, marketing: false })
  const [busy, setBusy] = useState(false)
  useScrollLock()
  const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await onAccept({ terms_version: LEGAL_VERSION, terms_accepted_at: new Date().toISOString(), marketing_opt_in: v.marketing }) }
    catch (e2) { setErr(friendlyAuthError(e2)); setBusy(false) }
  }
  return (
    <div className="iv-onb" role="dialog" aria-modal="true" aria-labelledby="iv-tg-h">
      <form className="au-card iv-onb-card iv-tg" onSubmit={submit}>
        <span className="iv-onb-mark"><ShieldCheck size={24} /></span>
        <h2 id="iv-tg-h">Before you continue</h2>
        <p>We have published our Terms of Service, Privacy Policy and Investment Disclaimer. Please read them and accept to keep using Polygon Intel.</p>
        <Consent v={v} set={(k, x) => setV((p) => ({ ...p, [k]: x }))} />
        {err && <p className="iv-onb-err">{err}</p>}
        <div className="iv-onb-foot">
          <button type="button" className="iv-link" onClick={onSignOut}>Sign out</button>
          <button type="submit" className="au-pill au-pill-dark iv-onb-go" disabled={busy || !v.terms}>{busy ? 'Saving…' : 'Accept and continue'}</button>
        </div>
      </form>
    </div>
  )
}
