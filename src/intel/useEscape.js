import { useEffect } from 'react'

// Calls fn when the user presses Escape, while `on` is true.
export function useEscape(fn, on = true) {
  useEffect(() => {
    if (!on) return
    const h = (e) => { if (e.key === 'Escape') fn() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [fn, on])
}

// Stops the page behind a pop-up from scrolling while it is open.
export function useScrollLock() {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
}
