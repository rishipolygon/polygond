// Downloads for every card on Intel: each card can be saved as a picture (as shown) and,
// where it has data, as a formatted Excel workbook, PDF or CSV. Cards register here, so the
// view-level download can put every table on the view into one workbook.
import { createContext, useContext, useEffect, useId, useRef } from 'react'
import ExportMenu from './ExportMenu.jsx'

const Ctx = createContext(null)

export function ExportScope({ children }) {
  const reg = useRef(new Map())
  return <Ctx.Provider value={reg}>{children}</Ctx.Provider>
}

const slugOf = (s) => String(s || 'intel').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'intel'
// a card's heading, without the Live and Stale badges
const textOf = (el, sel) => el?.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim().replace(/(\s*\b(Live|Stale))+$/, '').trim() || ''

// entry: { node: () => element, name: () => string, make: () => spec | null }
export function useExport(on, entry) {
  const reg = useContext(Ctx)
  const key = useId()
  const ref = useRef(entry)
  ref.current = entry
  useEffect(() => {
    if (!reg || !on) return undefined
    const e = { get: () => ref.current }
    reg.current.set(key, e)
    return () => { if (reg.current.get(key) === e) reg.current.delete(key) }
  }, [reg, key, on])
}

// The spec for one card: its own data (make) plus its title, and the card itself for the picture.
function cardSpec(box, make, fallback) {
  const el = box.current
  const name = textOf(el, 'h2, h3') || fallback || 'Polygon Intel'
  const base = make ? make() : null
  return { title: name, sub: textOf(el, '.iv-card-h p'), ...base, slug: slugOf(base?.slug || name), node: el, picture: el }
}

// The download button for a card. box: a ref to the card element. make: the card's data spec, if it has one.
export function CardExport({ box, make, name }) {
  useExport(Boolean(make), { node: () => box.current, name: () => textOf(box.current, 'h2, h3') || name, make: () => cardSpec(box, make, name) })
  return (
    <ExportMenu compact what={name || 'this card'} make={() => cardSpec(box, make, name)}
      formats={make ? ['xlsx', 'snap', 'pdf', 'csv'] : ['snap']}
      hints={{ xlsx: 'Formatted workbook with the data and a picture', csv: 'The main table, raw' }} />
  )
}

// Every table on the view in one workbook, or a picture of the whole view.
export function ViewExport({ label, box }) {
  const reg = useContext(Ctx)
  const make = () => {
    const entries = [...(reg?.current.values() || [])].map((e) => e.get()).filter((e) => e.node())
      .sort((a, b) => (a.node().compareDocumentPosition(b.node()) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    const sheets = [], text = [], names = []
    for (const e of entries) {
      let sp = null
      try { sp = e.make() } catch (err) { console.error(err) }
      if (!sp?.sheets?.length) continue
      const nm = sp.title || e.name()
      names.push(nm)
      sp.sheets.forEach((sh) => sheets.push({ ...sh, name: sp.sheets.length === 1 ? nm : `${nm} · ${sh.name}`, title: sh.title ? `${nm}: ${sh.title}` : nm, pdf: sh.pdf }))
      if (sp.stats?.length) text.push([nm, sp.stats.map(([l, v]) => `${l}: ${v}`).join('  ·  ')])
    }
    return {
      slug: slugOf(label), title: `Polygon Intel: ${label}`, sub: `Every table on the ${label} view, one sheet each`,
      asOf: new Date().toISOString().slice(0, 10),
      text: [['In this workbook', names.join(' · ') || 'No tables on this view yet.'], ...text],
      sheets, node: box.current,
    }
  }
  return (
    <ExportMenu what={`the ${label} view`} label="Download" make={make} formats={['xlsx', 'snap']}
      hints={{ xlsx: 'Every table on this view, formatted, one sheet each', snap: 'PNG of the whole view, as shown' }} />
  )
}
