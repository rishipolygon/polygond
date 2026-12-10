// Energy TLDR: short briefs and lessons as decks of cards. One idea per card, tap or swipe.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock, X } from 'lucide-react'
import { briefs, deckById, lessonOfDay, lessons } from './tldrData.js'

const when = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
const label = (d) => (d.kind === 'daily' ? 'Morning brief' : d.kind === 'weekly' ? 'Week in review' : `Lesson · ${d.topic}`)
const num = (v) => (typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 3 }) : v)

function Bars({ rows, unit }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value))) || 1
  return (
    <div className="tl-bars">
      {rows.map((r) => (
        <div key={r.label} className="tl-bar">
          <span>{r.label}</span>
          <div><i className={r.tone || ''} style={{ width: `${Math.max(3, (Math.abs(r.value) / max) * 100)}%` }} /></div>
          <b>{r.text || num(r.value)}</b>
        </div>
      ))}
      {unit && <small>{unit}</small>}
    </div>
  )
}

function Curve({ points, unit }) {
  const W = 320, H = 150, P = 18
  const vs = points.map((p) => p.value), lo = Math.min(...vs), hi = Math.max(...vs), sp = hi - lo || 1
  const X = (i) => P + (i * (W - 2 * P)) / (points.length - 1), Y = (v) => 26 + ((hi - v) / sp) * (H - 60)
  const cls = (a, b) => (a > b ? 'b' : a < b ? 'u' : 'f')
  return (
    <svg className="tl-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Curve from ${points[0].label} ${points[0].value} to ${points.at(-1).label} ${points.at(-1).value}${unit ? ' ' + unit : ''}`}>
      {points.slice(0, -1).map((p, i) => <line key={p.label} className={cls(p.value, points[i + 1].value)} x1={X(i)} y1={Y(p.value)} x2={X(i + 1)} y2={Y(points[i + 1].value)} />)}
      {points.map((p, i) => (
        <g key={p.label}>
          <circle className={cls(points[Math.max(0, i - 1)].value, points[Math.max(1, i)].value)} cx={X(i)} cy={Y(p.value)} r="4.5" />
          <text className="v" x={X(i)} y={Y(p.value) - 10} textAnchor="middle">{num(p.value)}</text>
          <text x={X(i)} y={H - 8} textAnchor="middle">{p.label}</text>
        </g>
      ))}
    </svg>
  )
}

function Quiz({ c }) {
  const [pick, setPick] = useState(null)
  return (
    <div className="tl-quiz">
      {c.options.map((o, i) => (
        <button key={o} type="button" disabled={pick != null} className={pick == null ? '' : i === c.answer ? 'ok' : i === pick ? 'no' : 'dim'} onClick={(e) => { e.stopPropagation(); setPick(i) }}>
          {o}{pick != null && i === c.answer && <Check size={16} />}
        </button>
      ))}
      {pick != null && <p>{pick === c.answer ? 'Right. ' : 'Not quite. '}{c.why}</p>}
    </div>
  )
}

function CardBody({ c, deck, onOpen }) {
  return (
    <div className={`tl-card tl-k-${c.kind}`}>
      {c.kicker && <em className="tl-kicker">{c.kicker}</em>}
      {c.kind === 'quiz' ? <h3>{c.q}</h3> : c.title && (c.kind === 'cover' ? <h2>{c.title}</h2> : <h3>{c.title}</h3>)}
      {c.kind === 'stat' && (
        <div className="tl-stat">
          <b>{c.value}</b>{c.unit && <small>{c.unit}</small>}
          {c.chg && <span className={`iv-pill ${c.tone === 'up' ? 'up' : c.tone === 'dn' ? 'dn' : 'fl'}`}>{c.chg}</span>}
        </div>
      )}
      {c.kind === 'formula' && <div className="tl-formula">{c.lines.map((l) => <span key={l}>{l}</span>)}</div>}
      {c.kind === 'curve' && <Curve points={c.points} unit={c.unit} />}
      {c.rows && <Bars rows={c.rows} unit={c.unit} />}
      {c.kind === 'flow' && <ol className="tl-flow">{c.steps.map((s) => <li key={s.label}><b>{s.label}</b>{s.sub && <span>{s.sub}</span>}</li>)}</ol>}
      {c.body && <p>{c.body}</p>}
      {c.points && c.kind !== 'curve' && <ul className="tl-points">{c.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      {c.kind === 'quiz' && <Quiz c={c} />}
      {c.items && (
        <ul className="tl-links">
          {c.items.map((x) => <li key={x.url || x.title}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}><b>{x.title}</b><span>{x.source} <ArrowUpRight size={12} /></span></a> : <><b>{x.title}</b>{x.sub && <span>{x.sub}</span>}</>}</li>)}
        </ul>
      )}
      {c.note && <small className="tl-note">{c.note}</small>}
      {c.kind === 'cover' && <span className="tl-meta"><Clock size={14} /> {deck.minutes || 2} min · {deck.cards.length} cards{deck.date ? ` · ${when(deck.date)}` : ''}</span>}
      {c.kind === 'end' && c.next && deckById(c.next) && <button type="button" className="tl-next" onClick={(e) => { e.stopPropagation(); onOpen(c.next) }}>Next: {deckById(c.next).title} <ArrowRight size={16} /></button>}
    </div>
  )
}

// The player: one card at a time, progress on top. Tap the right side or swipe for the next card.
export function Deck({ deck, onClose, onOpen }) {
  const [i, setI] = useState(0)
  const n = deck.cards.length
  const go = useCallback((d) => setI((x) => Math.max(0, Math.min(n - 1, x + d))), [n])
  const touch = useRef(null)
  useEffect(() => { setI(0) }, [deck.id])
  useEffect(() => {
    const key = (e) => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1) } else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev }
  }, [go, onClose])
  // Rendered on the body so the site bar and the phone dock cannot sit on top of it
  return createPortal(
    <div className="ix-theme iv tl-over" role="dialog" aria-modal="true" aria-label={deck.title} onClick={onClose}>
      <div className={`tl-player tl-${deck.kind}`} onClick={(e) => e.stopPropagation()}>
        <div className="tl-prog" aria-hidden="true">{deck.cards.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        <header>
          <span>{label(deck)}</span>
          <span className="tl-count">{i + 1} of {n}</span>
          <button type="button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="tl-stage" key={i}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); go(e.clientX - r.left < r.width * 0.3 ? -1 : 1) }}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
          onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(dx) > 45) { e.preventDefault(); go(dx < 0 ? 1 : -1) } }}>
          <CardBody c={deck.cards[i]} deck={deck} onOpen={onOpen} />
        </div>
        <footer>
          <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous card"><ArrowLeft size={18} /></button>
          <small>{deck.kind === 'lesson' ? 'Examples, not market prices.' : 'General market information, not advice.'}</small>
          {i < n - 1 ? <button type="button" className="go" onClick={() => go(1)} aria-label="Next card">Next <ArrowRight size={18} /></button> : <button type="button" className="go" onClick={onClose}>Done <Check size={18} /></button>}
        </footer>
      </div>
    </div>,
    document.body,
  )
}

export function Tile({ deck, onOpen, big }) {
  return (
    <button type="button" className={`tl-tile tl-${deck.kind}${big ? ' big' : ''}`} onClick={() => onOpen(deck.id)}>
      <em>{label(deck)}{deck.date ? ` · ${when(deck.date)}` : ''}</em>
      <b>{deck.title}</b>
      <span>{deck.summary}</span>
      <small><Clock size={13} /> {deck.minutes || 2} min · {deck.cards.length} cards <ArrowRight size={14} /></small>
    </button>
  )
}

// The card on the Overview: today's brief, or a lesson until the first brief lands
export function TldrCard({ Card, go }) {
  const b = briefs[0], l = lessonOfDay()
  if (!b && !l) return null
  const open = (id) => go({ v: 'tldr', d: id })
  return (
    <Card title="Energy TLDR" sub={b ? 'The market in two minutes, one card at a time' : 'Short lessons, one idea per card'} noExport
      action={<button type="button" className="iv-link" onClick={() => go({ v: 'tldr' })}>All briefs and lessons <ArrowRight size={15} /></button>}>
      <div className="tl-row">
        {b && <Tile deck={b} onOpen={open} big />}
        {l && <Tile deck={l} onOpen={open} big={!b} />}
      </div>
    </Card>
  )
}

export default function Tldr({ Card, go, open }) {
  const deck = open ? deckById(open) : null
  const show = (id) => go({ v: 'tldr', d: id })
  const daily = briefs.filter((b) => b.kind === 'daily'), weekly = briefs.filter((b) => b.kind === 'weekly')
  return (
    <div className="iv-stack">
      <Card title="Briefs" sub="A morning brief every weekday before the open, and a week in review on Fridays. Every figure comes from this terminal's data." noExport>
        {briefs.length ? (
          <div className="tl-grid">
            {daily[0] && <Tile deck={daily[0]} onOpen={show} big />}
            {weekly[0] && <Tile deck={weekly[0]} onOpen={show} big />}
            {briefs.filter((b) => b !== daily[0] && b !== weekly[0]).slice(0, 10).map((b) => <Tile key={b.id} deck={b} onOpen={show} />)}
          </div>
        ) : <p className="iv-empty">The first morning brief lands on the next weekday morning. The lessons below are ready now.</p>}
      </Card>
      <Card title="Lessons" sub="Energy markets in two minutes each. One idea per card, with a quick check at the end." noExport>
        <div className="tl-grid">{lessons.map((l) => <Tile key={l.id} deck={l} onOpen={show} />)}</div>
      </Card>
      {deck && <Deck deck={deck} onClose={() => go({ v: 'tldr', d: null })} onOpen={show} />}
    </div>
  )
}
