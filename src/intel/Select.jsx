import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

// A dropdown in the site design (the native list cannot be styled and was
// unreadable in dark mode). Keyboard: arrows, Home, End, Enter, Escape, letters.
export default function Select({ value, onChange, options, required, placeholder = 'Choose one' }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const box = useRef(null), list = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])
  useEffect(() => { if (open && hi >= 0) list.current?.children[hi]?.scrollIntoView({ block: 'nearest' }) }, [open, hi])

  const show = () => { setHi(Math.max(0, options.indexOf(value))); setOpen(true) }
  const pick = (o) => { onChange(o); setOpen(false) }
  function key(e) {
    const k = e.key
    if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); show(); return }
    if (!open) return
    if (k === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(options.length - 1, h + 1)) }
    else if (k === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)) }
    else if (k === 'Home') { e.preventDefault(); setHi(0) }
    else if (k === 'End') { e.preventDefault(); setHi(options.length - 1) }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (options[hi]) pick(options[hi]) }
    else if (k === 'Escape' || k === 'Tab') setOpen(false)
    else if (k.length === 1) { const i = options.findIndex((o) => o.toLowerCase().startsWith(k.toLowerCase())); if (i >= 0) setHi(i) }
  }

  return (
    <div className={`lg-select${open ? ' open' : ''}`} ref={box}>
      <button type="button" className={`lg-select-btn${value ? '' : ' empty'}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={key}>
        <span>{value || placeholder}</span><ChevronDown size={16} />
      </button>
      {/* keeps the browser's "required" check working */}
      <input className="lg-select-req" tabIndex={-1} aria-hidden="true" required={required} value={value} onChange={() => {}}
        onFocus={() => box.current?.querySelector('button')?.focus()} />
      {open && (
        <ul className="lg-select-list" role="listbox" id={id} ref={list}>
          {options.map((o, i) => (
            <li key={o} role="option" aria-selected={o === value} className={`${i === hi ? 'hi' : ''}${o === value ? ' on' : ''}`}
              onMouseEnter={() => setHi(i)} onMouseDown={(e) => { e.preventDefault(); pick(o) }}>
              <span>{o}</span>{o === value && <Check size={15} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
