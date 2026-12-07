import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useSubscribe, isSubscribed } from '../lib/subscribe.js'

// A small card that slides in once a reader is most of the way through a note.
// Shown at most once per visit (closing it holds for the session), never to
// someone who subscribed on this device, and it never covers the page.

const CLOSED_KEY = 'pd-nudge-closed'
const AT = 0.7 // share of the article read before it appears

function closedThisVisit() {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === '1'
  } catch {
    return false
  }
}

export default function SubscribeNudge() {
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(() => isSubscribed() || closedThisVisit())
  const { email, setEmail, status, submit } = useSubscribe('note-nudge')

  useEffect(() => {
    if (gone || open) return
    function onScroll() {
      const article = document.querySelector('.article')
      if (!article) return
      const r = article.getBoundingClientRect()
      const read = (window.innerHeight - r.top) / r.height
      if (read >= AT) setOpen(true)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [gone, open])

  function close() {
    try {
      sessionStorage.setItem(CLOSED_KEY, '1')
    } catch {
      /* ignore */
    }
    setOpen(false)
    setTimeout(() => setGone(true), 450)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Thank them, then get out of the way.
  useEffect(() => {
    if (status !== 'done') return
    const t = setTimeout(close, 2500)
    return () => clearTimeout(t)
  }, [status])

  if (gone) return null

  return (
    <aside className={`au-card sn${open ? ' sn-open' : ''}`} aria-label="Subscribe to Polygon Digital" aria-hidden={!open}>
      <button type="button" className="sn-x" onClick={close} aria-label="Close" tabIndex={open ? 0 : -1}>
        <X size={16} />
      </button>
      <span className="au-eyebrow">Enjoying this note?</span>
      <p className="sn-title">Get the next one by email.</p>
      {status === 'done' ? (
        <p className="sn-msg">You're on the list. Thank you.</p>
      ) : (
        <form className="sn-form" onSubmit={submit}>
          <input
            type="email"
            required
            placeholder="you@email.com"
            aria-label="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            tabIndex={open ? 0 : -1}
          />
          <button type="submit" disabled={status === 'sending'} tabIndex={open ? 0 : -1}>
            {status === 'sending' ? 'Sending…' : 'Subscribe'}
          </button>
        </form>
      )}
      {status === 'soon' && <p className="sn-msg">Email signup is coming soon.</p>}
      {status === 'error' && <p className="sn-msg">Something went wrong. Please try again.</p>}
      <p className="sn-fine">No spam. Just new research.</p>
    </aside>
  )
}
