import { useEffect, useRef, useState } from 'react'
import { WRITERS } from './exports.js'
import { Download, FileSpreadsheet, FileText, Image, Loader2, Table2 } from 'lucide-react'

const ITEMS = {
  xlsx: [FileSpreadsheet, 'Excel workbook', 'Formatted, with summary and full data'],
  pdf: [FileText, 'PDF report', 'Branded report to print or share'],
  png: [Image, 'Chart image', 'PNG for slides and email'],
  csv: [Table2, 'CSV', 'Raw data for other tools'],
}

// Export button with a menu of formats. make() returns the export spec.
export default function ExportMenu({ make, formats = ['xlsx', 'pdf', 'png', 'csv'], what = 'this view' }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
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

  return (
    <div className="iv-exp" ref={box}>
      <button type="button" className="iv-link iv-exp-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Download size={14} /> Export
      </button>
      {open && (
        <div className="iv-exp-pop" role="menu" aria-label={`Export ${what}`}>
          {formats.map((k) => {
            const [Icon, label, hint] = ITEMS[k]
            return (
              <button key={k} type="button" role="menuitem" disabled={Boolean(busy)} onClick={() => run(k)}>
                <span className="iv-exp-ico">{busy === k ? <Loader2 size={16} className="iv-spin" /> : <Icon size={16} />}</span>
                <span><b>{label}</b><small>{busy === k ? 'Preparing…' : hint}</small></span>
              </button>
            )
          })}
          {err && <p className="iv-exp-err" role="alert">{err}</p>}
        </div>
      )}
    </div>
  )
}
