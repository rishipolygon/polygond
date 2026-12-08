import { useEffect, useRef, useState } from 'react'

// Polygon Intel buttons: the page dims around the button and green rings run
// out from behind it.
// Mouse only, on hover, for as long as the pointer stays on the button.
// People who ask for less motion get the dim only.
const SEL = '.au-pill-intel, .au-intel-btn, [data-spotlight]'

export default function IntelSpotlight() {
  const [box, setBox] = useState(null)
  const cur = useRef(null)

  useEffect(() => {
    // Hover only: phones get no spotlight.
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return
    let t = null
    const measure = () => {
      const el = cur.current; if (!el) return
      const r = (el.querySelector('.au-intel-face') || el).getBoundingClientRect()
      // Rings grow by a set distance, not a set factor, so a wide button
      // does not throw them off the screen.
      setBox({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, sx: 1 + (2 * Math.min(120, Math.max(18, (window.innerWidth - r.width) / 2))) / r.width, sy: 1 + 150 / r.height })
    }
    const show = (el) => { clearTimeout(t); cur.current?.classList.remove('ip-lit'); cur.current = el; el.classList.add('ip-lit'); measure(); t = setTimeout(measure, 260) }
    const hide = () => { clearTimeout(t); cur.current?.classList.remove('ip-lit'); cur.current = null; setBox(null) }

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

  const last = useRef({ x: 0, y: 0, w: 0, h: 0, sx: 2.6, sy: 4.2 })
  if (box) last.current = box
  const b = last.current
  return (
    <div
      className={`ip-spot${box ? ' on' : ''}`}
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
