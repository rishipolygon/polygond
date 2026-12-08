import { useState } from 'react'
import { Check, LogOut, SlidersHorizontal, X } from 'lucide-react'
import { useEscape, useScrollLock } from './useEscape.js'
import ProfileFields from './ProfileFields.jsx'
import { COLORS, profileOf, friendlyAuthError } from './profile.js'
import { playTick } from './sound.js'

// Profile: the user's details, avatar colour and quick links. With `required`
// it is the "finish your profile" step for accounts made before sign-up asked
// for details, and it cannot be closed.
export default function ProfilePanel({ user, onSave, onClose, onTopics, onSignOut, required = false }) {
  const [v, setV] = useState(() => profileOf(user))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState(false)
  const set = (k, x) => { setV((p) => ({ ...p, [k]: x })); setSaved(false) }
  useEscape(onClose, !required)
  useScrollLock()
  const ini = `${v.first_name[0] || ''}${v.last_name[0] || ''}`.toUpperCase() || (user?.email || '?')[0].toUpperCase()

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const out = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' ? x.trim() : x]))
      if (out.role === 'Student') { out.company = ''; out.job_title = '' }
      await onSave(out)
      setSaved(true)
      if (required) onClose()
    } catch (e2) { setErr(friendlyAuthError(e2)) } finally { setBusy(false) }
  }

  return (
    <div className="iv-onb" role="dialog" aria-modal="true" aria-labelledby="iv-prof-h" onMouseDown={(e) => { if (!required && e.target === e.currentTarget) onClose() }}>
      <form className="au-card iv-onb-card iv-prof" onSubmit={submit}>
        {!required && <button type="button" className="iv-prof-x" onClick={onClose} aria-label="Close"><X size={18} /></button>}
        <div className="iv-prof-head">
          <span className="iv-prof-av" style={{ background: v.color }}>{ini}</span>
          <div>
            <h2 id="iv-prof-h">{required ? 'Finish your profile' : 'Your profile'}</h2>
            <p>{required ? 'A few details help us build the right markets for you.' : user?.email}</p>
          </div>
        </div>

        {!required && (
          <div className="iv-prof-colors" role="radiogroup" aria-label="Avatar colour">
            <span>Avatar colour</span>
            {COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={v.color === c} aria-label={c} className={v.color === c ? 'on' : ''} style={{ background: c }} onClick={() => { playTick(); set('color', c) }}>
                {v.color === c && <Check size={13} strokeWidth={3} />}
              </button>
            ))}
          </div>
        )}

        <ProfileFields v={v} set={set} full={!required} />

        {err && <p className="iv-onb-err">{err}</p>}
        <div className="iv-onb-foot">
          {required
            ? <button type="button" className="iv-link" onClick={onSignOut}><LogOut size={14} /> Sign out</button>
            : <button type="button" className="iv-link" onClick={() => { onClose(); onTopics() }}><SlidersHorizontal size={14} /> Edit my topics</button>}
          <span className="iv-onb-btns">
            {!required && <button type="button" className="iv-btn-ghost" onClick={onClose}>{saved ? 'Close' : 'Cancel'}</button>}
            <button type="submit" className="au-pill au-pill-dark iv-onb-go" disabled={busy}>
              {busy ? 'Saving…' : saved ? <><Check size={16} /> Saved</> : required ? 'Continue' : 'Save changes'}
            </button>
          </span>
        </div>
      </form>
    </div>
  )
}
