import { useEffect, useState } from 'react'

// True on phone-width screens. Charts drawn in a fixed viewBox use it to draw narrower,
// so their text stays readable instead of shrinking with a 1100-wide drawing.
export default function useNarrow(q = '(max-width: 640px)') {
  const [n, setN] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const f = () => setN(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [q])
  return n
}
