import { useEffect, useRef, useState } from 'react'

// Hovering a Polygon Intel button dims the whole page around it and sends
// green rings out from behind the button. Pointer devices only; the rings
// stay off for people who ask for less motion.
const SEL = '.au-pill-intel, .au-intel-btn, [data-spotlight]'

export default function IntelSpotlight() {
  const [box, setBox] = useState(null)
  const cur = useRef(null)

  useEffect(() => {
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return
    const measure = () => {
      const el = cur.current; if (!el) return
      const r = (el.querySelector('.au-intel-face') || el).getBoundingClientRect()
      setBox({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height })
    }
    let t = null
    const over = (e) => {
      const el = e.target.closest?.(SEL)
      if (!el || el === cur.current) return
      clearTimeout(t); cur.current = el
      // the nav button grows on hover: measure after it opens too
      measure(); t = setTimeout(measure, 260)
    }
    const out = (e) => {
      if (!cur.current) return
      if (e.relatedTarget && cur.current.contains(e.relatedTarget)) return
      if (e.target.closest?.(SEL) !== cur.current) return
      clearTimeout(t); cur.current = null; setBox(null)
    }
    const move = () => cur.current && measure()
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)
    window.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', move)
    return () => {
      clearTimeout(t)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
    }
  }, [])

  const last = useRef({ x: 0, y: 0, w: 0, h: 0 })
  if (box) last.current = box
  const b = last.current
  return (
    <div
      className={`ip-spot${box ? ' on' : ''}`}
      aria-hidden="true"
      style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--w': `${b.w}px`, '--h': `${b.h}px` }}
    >
      <div className="ip-spot-glow" />
      <div className="ip-spot-rings">
        <i /><i /><i />
      </div>
    </div>
  )
}
