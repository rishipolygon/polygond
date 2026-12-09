import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { WRITERS } from './exports.js'
import { Camera, Download, FileSpreadsheet, FileText, Image, Loader2, Table2 } from 'lucide-react'

const ITEMS = {
  xlsx: [FileSpreadsheet, 'Excel workbook', 'Formatted, with summary and full data'],
  pdf: [FileText, 'PDF report', 'Branded report to print or share'],
  png: [Image, 'Chart image', 'PNG for slides and email'],
  snap: [Camera, 'Picture', 'PNG of this, as shown on screen'],
  csv: [Table2, 'CSV', 'Raw data for other tools'],
}

// Export button with a menu of formats. make() returns the export spec.
// compact: an icon-only button, for card headers. hints: per-format hint text overrides.
export default function ExportMenu({ make, formats = ['xlsx', 'pdf', 'png', 'csv'], what = 'this view', compact = false, hints = {}, label = 'Export' }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')
  const box = useRef(null), pop = useRef(null)
  // phones: the menu is a sheet along the bottom of the screen, above the view bar, so it is never cut off
  const sheet = open && typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!box.current?.contains(e.target) && !pop.current?.contains(e.target) && !e.target.closest?.('.iv-exp-back')) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])

  async function run(k) {
    setBusy(k); setErr('')
    try {
      await WRITERS[k](make())
      setOpen(false)
    } catch (e) {
      console.error(e)
      setErr('The export failed. Try again.')
    } finally { setBusy(null) }
  }

  const menu = (
    <div ref={pop} className={`iv-exp-pop${sheet ? ' iv-exp-sheet' : ''}`} role="menu" aria-label={`Export ${what}`}>
      {formats.map((k) => {
        const [Icon, name, hint] = ITEMS[k]
        return (
          <button key={k} type="button" role="menuitem" disabled={Boolean(busy)} onClick={() => run(k)}>
            <span className="iv-exp-ico">{busy === k ? <Loader2 size={16} className="iv-spin" /> : <Icon size={16} />}</span>
            <span><b>{name}</b><small>{busy === k ? 'Preparing…' : hints[k] || hint}</small></span>
          </button>
        )
      })}
      {err && <p className="iv-exp-err" role="alert">{err}</p>}
    </div>
  )

  return (
    <div className="iv-exp" ref={box}>
      <button type="button" className={compact ? 'iv-icon-btn iv-exp-ico-btn' : 'iv-link iv-exp-btn'} aria-haspopup="menu" aria-expanded={open}
        aria-label={compact ? `Download ${what}` : undefined} title={compact ? `Download ${what}: Excel or picture` : undefined} onClick={() => setOpen((o) => !o)}>
        <Download size={compact ? 15 : 14} />{!compact && ` ${label}`}
      </button>
      {open && !sheet && menu}
      {sheet && createPortal(<><div className="iv-exp-back" aria-hidden="true" onClick={() => setOpen(false)} />{menu}</>, document.querySelector('.ix-theme') || document.body)}
    </div>
  )
}
