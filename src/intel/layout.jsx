// A user's own layout: which cards show on each view, in what order and how wide,
// and which cards from other views are pinned to the Overview. Saved on the device
// and, for signed-in users, on the account.
import { Children, createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { GripVertical, Plus, RotateCcw, X } from 'lucide-react'

const KEY = 'pi-layout'
const EMPTY = { v: 1, views: {}, pins: [] }
const WIDTHS = [4, 6, 8, 12]
const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x?.v === 1 ? x : null } catch { return null } }
const blank = () => ({ order: [], hidden: [], span: {} })

const Ctx = createContext(null)
export const useLayout = () => useContext(Ctx)

export function LayoutProvider({ user, updateProfile, children }) {
  const [layout, setLayout] = useState(() => read() || (user?.user_metadata?.layout?.v === 1 ? user.user_metadata.layout : EMPTY))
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
      layout,
      viewOf: (v) => layout.views[v] || blank(),
      setOrder: (v, ids) => change((l) => { at(l, v).order = ids }),
      toggleHide: (v, id) => change((l) => { const x = at(l, v); x.hidden = x.hidden.includes(id) ? x.hidden.filter((k) => k !== id) : [...x.hidden, id] }),
      togglePin: (key) => change((l) => { l.pins = l.pins.includes(key) ? l.pins.filter((k) => k !== key) : [...l.pins, key] }),
      reset: (v) => change((l) => { for (const k of Object.keys(l.views)) if (k === v || k.startsWith(`${v}-`)) delete l.views[k]; if (v === 'overview') l.pins = [] }),
    }
  }, [layout, change])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

// One card on a board. id: stable key. title: its name in the controls. span: default
// width out of 12. Every card can be dragged by its handle or removed; removed cards
// wait in an "Add back" row at the foot of the board.
export function Block({ children }) { return children }

export function Board({ view, children, className = '' }) {
  const L = useLayout()
  const st = L.viewOf(view)
  const box = useRef(null)
  const [dragging, setDragging] = useState(null)
  const kids = Children.toArray(children).filter((c) => c?.props?.id)
  const byId = Object.fromEntries(kids.map((c) => [c.props.id, c]))
  const ids = kids.map((c) => c.props.id)
  const order = [...st.order.filter((id) => byId[id]), ...ids.filter((id) => !st.order.includes(id))]
  const shown = order.filter((id) => !st.hidden.includes(id))
  const hidden = order.filter((id) => st.hidden.includes(id))
  const changed = st.order.length > 0 || st.hidden.length > 0

  // put id where target is: after it when moving later, before it when moving earlier
  const moveTo = (id, target) => {
    if (id === target) return
    const later = order.indexOf(target) > order.indexOf(id)
    const next = order.filter((k) => k !== id)
    next.splice(next.indexOf(target) + (later ? 1 : 0), 0, id)
    L.setOrder(view, next)
  }
  const step = (id, d) => { const t = shown[shown.indexOf(id) + d]; if (t) moveTo(id, t) }
  const remove = (id) => {
    if (view === 'overview' && id.startsWith('pin:')) L.togglePin(id.slice(4))
    else L.toggleHide(view, id)
  }

  // pointer drag on the handle: works with a mouse, a pen and a finger
  const down = (id) => (e) => {
    if (e.button > 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(id)
  }
  const move = (e) => {
    if (!dragging) return
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-lb]')
    if (el && el.parentElement === box.current) moveTo(dragging, el.dataset.lb)
  }
  const up = () => setDragging(null)
  const key = (id) => (e) => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (d) { e.preventDefault(); step(id, d) }
  }

  return (
    <div ref={box} className={`lb${dragging ? ' lb-dragging' : ''} ${className}`}>
      {shown.map((id) => {
        const p = byId[id].props
        const span = st.span[id] ?? p.span ?? 12
        return (
          <div key={id} data-lb={id} className={`lb-b${dragging === id ? ' lb-held' : ''}`} style={{ '--span': span }}>
            <div className="lb-ctl">
              <button type="button" className="lb-grip" onPointerDown={down(id)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key(id)}
                aria-label={`Move ${p.title}. Drag, or use the arrow keys`} title="Drag to move"><GripVertical size={14} /></button>
              <button type="button" onClick={() => remove(id)} aria-label={`Remove ${p.title}`} title="Remove"><X size={14} /></button>
            </div>
            <div className="lb-in">{p.children}</div>
          </div>
        )
      })}
      {changed && (
        <div className="lb-tray">
          {hidden.length > 0 && <span>Add back</span>}
          {hidden.map((id) => <button key={id} type="button" onClick={() => L.toggleHide(view, id)}><Plus size={14} /> {byId[id].props.title}</button>)}
          <button type="button" className="lb-reset" onClick={() => L.reset(view)}><RotateCcw size={14} /> Reset layout</button>
        </div>
      )}
    </div>
  )
}
