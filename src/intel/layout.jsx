// A user's own layout: which cards show on each view, in what order and how wide,
// and which cards from other views are pinned to the Overview. Saved on the device
// and, for signed-in users, on the account.
import { Children, createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, GripVertical, MoveHorizontal, Pin, PinOff } from 'lucide-react'

const KEY = 'pi-layout'
const EMPTY = { v: 1, views: {}, pins: [] }
const WIDTHS = [4, 6, 8, 12]
const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x?.v === 1 ? x : null } catch { return null } }
const blank = () => ({ order: [], hidden: [], span: {} })

const Ctx = createContext(null)
export const useLayout = () => useContext(Ctx)

export function LayoutProvider({ user, updateProfile, children }) {
  const [layout, setLayout] = useState(() => read() || (user?.user_metadata?.layout?.v === 1 ? user.user_metadata.layout : EMPTY))
  const [edit, setEdit] = useState(false)
  const timer = useRef(null)
  const change = useCallback((fn) => {
    setLayout((cur) => {
      const next = JSON.parse(JSON.stringify(cur))
      fn(next)
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode */ }
      clearTimeout(timer.current)
      if (user && !user.preview && updateProfile) timer.current = setTimeout(() => { Promise.resolve(updateProfile({ layout: next })).catch(() => {}) }, 1500)
      return next
    })
  }, [user, updateProfile])

  const api = useMemo(() => {
    const at = (l, v) => (l.views[v] ||= blank())
    return {
      layout, edit, setEdit,
      viewOf: (v) => layout.views[v] || blank(),
      setOrder: (v, ids) => change((l) => { at(l, v).order = ids }),
      toggleHide: (v, id) => change((l) => { const x = at(l, v); x.hidden = x.hidden.includes(id) ? x.hidden.filter((k) => k !== id) : [...x.hidden, id] }),
      setSpan: (v, id, n) => change((l) => { at(l, v).span[id] = n }),
      pinned: (key) => layout.pins.includes(key),
      togglePin: (key) => change((l) => { l.pins = l.pins.includes(key) ? l.pins.filter((k) => k !== key) : [...l.pins, key] }),
      reset: (v) => change((l) => { for (const k of Object.keys(l.views)) if (k === v || k.startsWith(`${v}-`)) delete l.views[k]; if (v === 'overview') l.pins = [] }),
    }
  }, [layout, edit, change])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

// One card on a board. id: stable key. title: its name in the edit bar. span: default
// width out of 12. pin: the key that brings this card to the Overview.
export function Block({ children }) { return children }

export function Board({ view, children, className = '' }) {
  const L = useLayout()
  const st = L.viewOf(view)
  const drag = useRef(null)
  const kids = Children.toArray(children).filter((c) => c?.props?.id)
  const byId = Object.fromEntries(kids.map((c) => [c.props.id, c]))
  const ids = kids.map((c) => c.props.id)
  const order = [...st.order.filter((id) => byId[id]), ...ids.filter((id) => !st.order.includes(id))]
  const shown = order.filter((id) => !st.hidden.includes(id))
  const hidden = order.filter((id) => st.hidden.includes(id))

  const place = (id, before) => {
    if (id === before) return
    const next = order.filter((k) => k !== id)
    next.splice(next.indexOf(before), 0, id)
    L.setOrder(view, next)
  }
  const step = (id, d) => {
    const i = shown.indexOf(id), j = i + d
    if (j < 0 || j >= shown.length) return
    const next = [...order]; const a = next.indexOf(id), b = next.indexOf(shown[j])
    next[a] = shown[j]; next[b] = id
    L.setOrder(view, next)
  }

  return (
    <div className={`lb${L.edit ? ' lb-edit' : ''} ${className}`}>
      {shown.map((id, i) => {
        const p = byId[id].props
        const span = st.span[id] ?? p.span ?? 12
        const isPin = view === 'overview' && id.startsWith('pin:')
        const key = isPin ? id.slice(4) : p.pin
        return (
          <div key={id} className="lb-b" style={{ '--span': span }} draggable={L.edit}
            onDragStart={(e) => { drag.current = id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id) }}
            onDragOver={(e) => { if (!L.edit || !drag.current) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); if (drag.current !== id && e.clientX > r.left + r.width * 0.25) place(drag.current, id) }}
            onDragEnd={() => { drag.current = null }}>
            {L.edit && (
              <div className="lb-bar">
                <span className="lb-grip" title="Drag to move"><GripVertical size={15} /></span>
                <b>{p.title}</b>
                <button type="button" onClick={() => step(id, -1)} disabled={i === 0} aria-label={`Move ${p.title} earlier`} title="Move earlier"><ChevronLeft size={15} /></button>
                <button type="button" onClick={() => step(id, 1)} disabled={i === shown.length - 1} aria-label={`Move ${p.title} later`} title="Move later"><ChevronRight size={15} /></button>
                <button type="button" className="lb-wide" onClick={() => L.setSpan(view, id, WIDTHS[(WIDTHS.indexOf(span) + 1) % WIDTHS.length])} aria-label={`Change the width of ${p.title}`} title="Change width"><MoveHorizontal size={15} /></button>
                {key && (isPin
                  ? <button type="button" onClick={() => L.togglePin(key)} aria-label={`Remove ${p.title} from the Overview`} title="Remove from Overview"><PinOff size={15} /></button>
                  : <button type="button" className={L.pinned(key) ? 'on' : ''} onClick={() => L.togglePin(key)} aria-pressed={L.pinned(key)} aria-label={`Pin ${p.title} to the Overview`} title={L.pinned(key) ? 'Pinned to Overview. Click to unpin' : 'Pin to Overview'}><Pin size={15} /></button>)}
                {!isPin && <button type="button" onClick={() => L.toggleHide(view, id)} aria-label={`Hide ${p.title}`} title="Hide"><EyeOff size={15} /></button>}
              </div>
            )}
            <div className="lb-in">{p.children}</div>
          </div>
        )
      })}
      {L.edit && hidden.length > 0 && (
        <div className="lb-tray">
          <span>Hidden</span>
          {hidden.map((id) => <button key={id} type="button" onClick={() => L.toggleHide(view, id)}><Eye size={14} /> {byId[id].props.title}</button>)}
        </div>
      )}
    </div>
  )
}
