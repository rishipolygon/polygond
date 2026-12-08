import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { useEscape, useScrollLock } from './useEscape.js'
import Mark from '../components/Mark.jsx'
import { TOPICS, MIN_PICK } from './interests.js'
import { playTick } from './sound.js'

// First sign-in: the user picks the topics they follow. The overview is built from them.
export default function Onboarding({ initial, onSave, onClose }) {
  const [pick, setPick] = useState(() => new Set(initial || []))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const editing = Boolean(initial?.length)
  useEscape(onClose, editing)
  useScrollLock()
  const toggle = (id) => playTick() || setPick((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })

  async function save(list) {
    setBusy(true); setErr('')
    try { await onSave(list) } catch (e) { setErr(e.message || 'Could not save. Try again.'); setBusy(false) }
  }

  const left = MIN_PICK - pick.size
  return (
    <div className="iv-onb" role="dialog" aria-modal="true" aria-labelledby="iv-onb-h" onMouseDown={(e) => { if (editing && e.target === e.currentTarget) onClose() }}>
      <div className="au-card iv-onb-card iv-onb-rel">
        {editing && <button type="button" className="iv-prof-x" onClick={onClose} aria-label="Close"><X size={18} /></button>}
        <span className="iv-onb-mark"><Mark size={26} /></span>
        <h2 id="iv-onb-h">{editing ? 'Edit your dashboard' : 'What brings you here?'}</h2>
        <p>Pick {MIN_PICK} or more topics. Your overview shows only these. You can change them at any time.</p>
        <div className="iv-onb-grid">
          {TOPICS.map((t) => {
            const on = pick.has(t.id)
            return (
              <button key={t.id} type="button" className={`iv-onb-chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggle(t.id)}>
                <span className="iv-onb-tick">{on && <Check size={13} strokeWidth={3} />}</span>
                <span><b>{t.label}</b><small>{t.hint}</small></span>
              </button>
            )
          })}
        </div>
        {err && <p className="iv-onb-err">{err}</p>}
        <div className="iv-onb-foot">
          {editing
            ? <button type="button" className="iv-btn-ghost" onClick={onClose}>Cancel</button>
            : <button type="button" className="iv-link" disabled={busy} onClick={() => save(TOPICS.map((t) => t.id))}>Show me everything</button>}
          <button type="button" className="au-pill au-pill-dark iv-onb-go" disabled={busy || left > 0} onClick={() => save([...pick])}>
            {left > 0 ? `Pick ${left} more` : busy ? 'Saving…' : editing ? 'Save' : 'Build my dashboard'}
          </button>
        </div>
      </div>
    </div>
  )
}
