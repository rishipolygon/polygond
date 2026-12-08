import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

// Polygon Intel buttons: the page dims around the button and green rings run
// out from behind it.
// - Mouse: on hover, for as long as the pointer stays on the button.
// - Touch: on a tap. The finger down lights it up, and the tap waits a moment
//   so the rings can play before the next page opens. A scroll cancels it.
// People who ask for less motion get the dim only, with no delay.
const SEL = '.au-pill-intel, .au-intel-btn, [data-spotlight]'
const TAP_MS = 620

export default function IntelSpotlight() {
  const [box, setBox] = useState(null)
  const [tap, setTap] = useState(false)
  const cur = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let t = null, go = null
    const measure = () => {
      const el = cur.current; if (!el) return
      const r = (el.querySelector('.au-intel-face') || el).getBoundingClientRect()
      // Rings grow by a set distance, not a set factor, so a full-width phone
      // button does not throw them off the screen.
      setBox({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, sx: 1 + (2 * Math.min(120, Math.max(18, (window.innerWidth - r.width) / 2))) / r.width, sy: 1 + 150 / r.height })
    }
    // .ip-lit gives the button its hover look (green mark, glow) on touch too.
    const show = (el) => { clearTimeout(t); cur.current?.classList.remove('ip-lit'); cur.current = el; el.classList.add('ip-lit'); measure(); t = setTimeout(measure, 260) }
    const hide = () => { clearTimeout(t); cur.current?.classList.remove('ip-lit'); cur.current = null; setBox(null); setTap(false) }

    // Mouse
    const over = (e) => {
      if (e.pointerType !== 'mouse') return
      const el = e.target.closest?.(SEL)
      if (el && el !== cur.current) show(el)
    }
    const out = (e) => {
      if (e.pointerType !== 'mouse' || !cur.current) return
      if (e.relatedTarget && cur.current.contains(e.relatedTarget)) return
      if (e.target.closest?.(SEL) === cur.current) hide()
    }

    // Touch
    const down = (e) => {
      if (e.pointerType === 'mouse') return
      const el = e.target.closest?.(SEL)
      if (el) { setTap(true); show(el) }
    }
    const cancel = (e) => { if (e.pointerType !== 'mouse' && cur.current && !go) hide() }
    const click = (e) => {
      const el = e.target.closest?.(SEL)
      if (!el || e.pointerType === 'mouse' || (e.pointerType === undefined && !window.matchMedia?.('(pointer: coarse)').matches)) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const href = el.getAttribute('href')
      if (!href || !href.startsWith('/')) return
      if (cur.current !== el) { setTap(true); show(el) }
      if (calm) { hide(); return } // no delay: the Link opens the page as usual
      e.preventDefault() // the Link sees this and waits for us
      clearTimeout(go)
      go = setTimeout(() => { go = null; navigate(href); hide() }, TAP_MS)
    }
    const move = () => cur.current && measure()

    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)
    document.addEventListener('pointerdown', down, { passive: true })
    document.addEventListener('pointercancel', cancel)
    document.addEventListener('click', click, true)
    window.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', move)
    return () => {
      clearTimeout(t); clearTimeout(go)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointercancel', cancel)
      document.removeEventListener('click', click, true)
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
    }
  }, [navigate])

  // A touch that lifts without a click (a long press, a drag off the button) clears itself.
  useEffect(() => {
    if (!box || !tap) return
    const t = setTimeout(() => { cur.current?.classList.remove('ip-lit'); cur.current = null; setBox(null); setTap(false) }, 2500)
    return () => clearTimeout(t)
  }, [box, tap])

  const last = useRef({ x: 0, y: 0, w: 0, h: 0, sx: 2.6, sy: 4.2 })
  if (box) last.current = box
  const b = last.current
  return (
    <div
      className={`ip-spot${box ? ' on' : ''}${tap ? ' tap' : ''}`}
      aria-hidden="true"
      style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--w': `${b.w}px`, '--h': `${b.h}px`, '--sx': b.sx, '--sy': b.sy }}
    >
      <div className="ip-spot-glow" />
      <div className="ip-spot-rings">
        <i /><i /><i />
      </div>
    </div>
  )
}
