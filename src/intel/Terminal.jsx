import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, LogOut, Search, SlidersHorizontal, UserRound, Volume2, VolumeX } from 'lucide-react'
import { useAuth } from './auth.jsx'
import Mark from '../components/Mark.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import TermChart, { Spark, fmt } from './TermChart.jsx'
import { useLiveData, useSince, REFRESH_MS } from './live.js'
import { layoutFor } from './interests.js'
import { insights, marketView } from './insights.js'
import Onboarding from './Onboarding.jsx'
import ProfilePanel from './ProfilePanel.jsx'
import ExportMenu from './ExportMenu.jsx'
import { seriesExport } from './exports.js'
import TermsGate from './TermsGate.jsx'
import { LEGAL_VERSION } from '../lib/legal.js'
import { marketStatus } from './markets.js'
import Technicals from './Technicals.jsx'
import Outlook from './Outlook.jsx'
import WtiCma from './WtiCma.jsx'
import { displayName, initials, profileOf, profileDone } from './profile.js'
import { ARRIVE_KEY } from './Login.jsx'
import { soundOn, setSound, playTick } from './sound.js'

// Polygon Intel terminal, in the research site's design language: floating
// pill nav, rounded cards with soft shadows, Plus Jakarta throughout.
// Views (?v=): overview, markets, technicals, outlook, balances, macro, odds.

const INSTRUMENTS = [
  { group: 'Crude', rows: [
    { id: 'wti', code: 'WTI', name: 'WTI Cushing' },
    { id: 'brent', code: 'Brent', name: 'Brent' },
    { id: 'wcs', code: 'WCS', name: 'WCS Hardisty', note: 'Monthly' },
  ] },
  { group: 'Futures (NYMEX)', rows: [
    { id: 'wti_f1', code: 'CL1', name: 'WTI futures, front month' },
    { id: 'ng_f1', code: 'NG1', name: 'Henry Hub futures, front month' },
    { id: 'wti_m1m4', code: 'CL1–CL4', name: 'WTI calendar spread, M1–M4' },
    { id: 'ng_m1m4', code: 'NG1–NG4', name: 'Henry Hub calendar spread, M1–M4' },
  ] },
  { group: 'Spreads', rows: [
    { id: 'wcs_wti', code: 'WCS–WTI', name: 'WCS differential', note: 'Monthly' },
    { id: 'brent_wti', code: 'Brent–WTI', name: 'Brent–WTI' },
    { id: 'crack_321', code: '3-2-1', name: '3-2-1 crack' },
  ] },
  { group: 'Gas and products', rows: [
    { id: 'henry_hub', code: 'HH', name: 'Henry Hub' },
    { id: 'ab_gas', code: 'AB gas', name: 'Alberta gas', note: 'Monthly' },
    { id: 'us_gasoline', code: 'US gasoline', name: 'US retail gasoline', note: 'Weekly' },
  ] },
  { group: 'FX', rows: [
    { id: 'cad_usd', code: 'USD/CAD', name: 'US dollar / Canadian dollar' },
    { id: 'eur_usd', code: 'EUR/USD', name: 'Euro / US dollar' },
    { id: 'usd_broad', code: 'USD index', name: 'Broad US dollar index' },
  ] },
  { group: 'Rates', rows: [
    { id: 'fed_funds', code: 'Fed funds', name: 'Effective fed funds' },
    { id: 'ust_2y', code: 'UST 2Y', name: 'US 2-year yield' },
    { id: 'ust_10y', code: 'UST 10Y', name: 'US 10-year yield' },
    { id: 'curve_2s10s', code: '2s10s', name: 'US 10Y minus 2Y' },
    { id: 'can_10y', code: 'Canada 10Y', name: 'Canada 10-year yield', note: 'Monthly' },
  ] },
  { group: 'Sentiment', rows: [
    { id: 'umcsent', code: 'UMich', name: 'Consumer sentiment', note: 'Monthly' },
    { id: 'mich_infl', code: 'Infl. exp.', name: '1-year inflation expectations', note: 'Monthly' },
  ] },
]
const ALL = INSTRUMENTS.flatMap((g) => g.rows.map((r) => ({ ...r, group: g.group })))
const byId = Object.fromEntries(ALL.map((x) => [x.id, x]))

const VIEWS = [
  ['overview', 'Overview'],
  ['markets', 'Markets'],
  ['technicals', 'Technicals'],
  ['cma', 'CMA'],
  ['outlook', 'Outlook'],
  ['balances', 'Balances'],
  ['macro', 'Macro'],
  ['odds', 'Odds'],
]
// Short labels for the phone's bottom bar (seven views)
const DOCK = { overview: 'Home', technicals: 'Charts', balances: 'Supply' }
const RANGES = [['1M', 1], ['3M', 3], ['6M', 6], ['1Y', 12], ['2Y', 24], ['Max', 0]]

// —— helpers ——
const back = (iso, months) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - months); return d.toISOString().slice(0, 10) }
const cut = (data, months, monthly) => {
  if (!data?.length || !months) return data || []
  const from = back(data[data.length - 1][0], monthly ? Math.max(months, 12) : months)
  return data.filter(([d]) => d >= from)
}
const at = (data, iso) => { let v = null; for (const p of data) { if (p[0] <= iso) v = p[1]; else break } return v }
const sign = (v) => (v > 0 ? 'up' : v < 0 ? 'dn' : 'fl')
const pm = (v, unit) => (v == null ? '—' : `${v > 0 ? '+' : ''}${fmt(v, unit)}`)
const pct = (v, d = 2) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(d)}%`)
const pp = (p) => (p == null ? '—' : `${(p * 100).toFixed(p < 0.01 && p > 0 ? 1 : 0)}%`)
const dfmt = (iso, freq) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', freq === 'monthly' ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' })
const unitLabel = (u) => (u === 'index' ? '' : u === 'pp' ? 'pts' : u)

function quote(s) {
  if (!s?.data?.length) return null
  const d = s.data
  const last = d[d.length - 1], prev = d.length > 1 ? d[d.length - 2] : null
  const chg = prev ? last[1] - prev[1] : null
  return { last, chg, chgPct: prev && prev[1] ? (chg / Math.abs(prev[1])) * 100 : null, vs: s.freq === 'monthly' ? 'm/m' : s.freq === 'weekly' ? 'w/w' : 'd/d' }
}

function greeting() {
  const h = +new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Edmonton' })
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

// —— small pieces ——
function Chg({ v, unit, p, vs }) {
  if (v == null) return null
  return (
    <span className={`iv-chg ${sign(v)}`}>
      {v > 0 ? '▲' : v < 0 ? '▼' : '■'} {pm(v, unit)}{p != null && <> · {pct(p)}</>}{vs && <em> {vs}</em>}
    </span>
  )
}

function Card({ title, sub, action, children, className = '' }) {
  return (
    <section className={`au-card iv-card ${className}`}>
      {(title || action) && (
        <header className="iv-card-h">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p>{sub}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

function Seg({ value, onChange, items }) {
  return (
    <div className="iv-seg" role="group">
      {items.map(([k, l]) => <button key={k} type="button" className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  )
}

// —— main ——
export default function Terminal() {
  const { user, signOut, interests, saveInterests, updateProfile } = useAuth()
  const [profOpen, setProfOpen] = useState(false)
  const needTerms = Boolean(user) && !user.preview && user.user_metadata?.terms_version !== LEGAL_VERSION
  const needProfile = !needTerms && Boolean(user) && !profileDone(user)
  const [editing, setEditing] = useState(false)
  const closeProf = useCallback(() => setProfOpen(false), [])
  const closeTopics = useCallback(() => setEditing(false), [])
  const [arrive, setArrive] = useState(() => sessionStorage.getItem(ARRIVE_KEY) === '1')
  useEffect(() => {
    if (!arrive) return
    sessionStorage.removeItem(ARRIVE_KEY)
    const t = setTimeout(() => setArrive(false), 900)
    return () => clearTimeout(t)
  }, [arrive])
  const [params, setParams] = useSearchParams()
  const { data, failed, tick, livePoly } = useLiveData()
  const since = useSince(tick)
  const view = VIEWS.find(([k]) => k === params.get('v'))?.[0] || 'overview'
  const sel = byId[params.get('s')] || byId.wti
  // phones: keep the active tab in view in the scrolling dock
  useEffect(() => {
    const dock = document.querySelector('.iv-dock'), on = dock?.querySelector('.on')
    if (dock && on) dock.scrollTo({ left: on.offsetLeft - (dock.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
  }, [view])
  const go = (next) => setParams({ ...Object.fromEntries(params), ...next }, { replace: false })

  const updated = data && new Date(data.generated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Edmonton', timeZoneName: 'short' })
  const name = displayName(user)

  return (
    <div className="ix-theme iv">
      <div className="iv-bg" aria-hidden="true"><span className="au-blob au-blob-1" /><span className="au-blob au-blob-3" /></div>
      {arrive && <div className="iv-arrive" aria-hidden="true"><span><Mark size={72} /></span></div>}

      <header className="au-nav-wrap iv-nav-wrap">
        <nav className="au-nav iv-nav" aria-label="Polygon Intel">
          <Link to="/polygon-intel" className="au-brand iv-brand"><Mark size={22} /><span>Polygon</span><b>Intel</b></Link>
          <div className="iv-tabs" role="tablist">
            {VIEWS.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => go({ v: k })}>{l}</button>
            ))}
          </div>
          <div className="au-nav-end iv-nav-end">
            <SearchBox onPick={(id) => go({ v: 'markets', s: id })} />
            <ThemeToggle />
            <Account user={user} onSignOut={signOut} onEdit={() => setEditing(true)} onProfile={() => setProfOpen(true)} />
          </div>
        </nav>
      </header>

      <nav className="iv-dock" aria-label="Views">
        {VIEWS.map(([k, l]) => (
          <button key={k} type="button" aria-current={view === k ? 'page' : undefined} aria-label={l} className={view === k ? 'on' : ''} onClick={() => go({ v: k })}>{DOCK[k] || l}</button>
        ))}
      </nav>

      <main className="iv-main">
        <div className="iv-head">
          <div>
            <h1>{greeting()}{name ? `, ${name}` : ''}</h1>
            <Clock />
          </div>
          <div className="iv-head-r">
            <MarketPills />
            <span className={`iv-live${failed ? ' off' : ''}`} title={failed ? 'The data could not load.' : `Data updated ${updated || '…'}. The screen refreshes every ${REFRESH_MS / 1000} seconds.`}>
              <i />Live · {since == null ? '—' : since < 2 ? 'just now' : `${since}s ago`}
            </span>
          </div>
        </div>

        {data && view === 'overview' && <Overview data={data} livePoly={livePoly} go={go} interests={interests} onEdit={() => setEditing(true)} />}
        {data && view === 'markets' && <Markets data={data} sel={sel} go={go} />}
        {data && view === 'technicals' && <Technicals data={data} list={ALL.filter((x) => data.series[x.id]?.data?.length)} sel={data.series[sel.id] ? sel : byId.wti} go={go} Card={Card} />}
        {data && view === 'cma' && <WtiCma data={data} Card={Card} />}
        {data && view === 'outlook' && <Outlook data={data} Card={Card} go={go} />}
        {data && view === 'balances' && <Balances data={data} />}
        {data && view === 'macro' && <Macro data={data} go={go} />}
        {data && view === 'odds' && <Odds data={data} livePoly={livePoly} />}

        <div className="iv-fine">
          <p><b>Not investment advice.</b> Polygon Intel gives general market information only. It is not a recommendation to buy, sell or hold
            any security, commodity or contract. Insights and technical signals are statistics and rules applied to past data, not forecasts. Agency forecasts are the named agency's view. CMA figures are calculated from public settles, not an official index. Prediction-market odds are what traders
            on those platforms price, not our view. Talk to a registered adviser before you act.</p>
          <p>Prices from FRED, EIA and the Government of Alberta are end-of-day or period averages and lag the market. Polymarket odds refresh
            live; Kalshi odds refresh with each data job. NYMEX futures come from the EIA's public republication, a few days behind; CFTC positioning is weekly. Live exchange data (CME, ICE, NGX) needs a licence and is not shown.</p>
          <p className="iv-fine-links"><Link to="/disclaimer">Disclaimer</Link><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link></p>
        </div>
      </main>

      {needTerms && <TermsGate onAccept={updateProfile} onSignOut={signOut} />}

      {!needTerms && (profOpen || needProfile) && (
        <ProfilePanel user={user} required={needProfile} onSave={updateProfile} onSignOut={signOut}
          onClose={closeProf} onTopics={() => setEditing(true)} />
      )}

      {!needTerms && !needProfile && !profOpen && (editing || (user && !interests)) && (
        <Onboarding initial={interests} onClose={closeTopics}
          onSave={async (list) => { await saveInterests(list); setEditing(false); go({ v: 'overview' }) }} />
      )}
    </div>
  )
}

// Today's date and the time, ticking each second, in the user's time zone.
const CLOCK = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const TIME = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'short' })
function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i) }, [])
  return <p className="iv-clock"><span>{CLOCK.format(now)}</span><b>{TIME.format(now)}</b></p>
}

// Open / closed pills for NYMEX, NYSE and TSX, refreshed each 30 seconds.
function MarketPills() {
  const [st, setSt] = useState(() => marketStatus())
  useEffect(() => { const i = setInterval(() => setSt(marketStatus()), 30000); return () => clearInterval(i) }, [])
  return (
    <div className="iv-mkts" aria-label="Market hours">
      {st.map((m) => (
        <span key={m.id} className={`iv-mkt${m.isOpen ? ' open' : ''}`} title={`${m.note}. ${m.isOpen ? 'Open' : 'Closed'}, ${m.label}.`}>
          <i />{m.name}<em>{m.isOpen ? 'Open' : 'Closed'}</em><small>{m.label}</small>
        </span>
      ))}
    </div>
  )
}

function SearchBox({ onPick }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (t ? ALL.filter((x) => `${x.code} ${x.name} ${x.group}`.toLowerCase().includes(t)) : ALL).slice(0, 8)
  }, [q])
  useEffect(() => {
    const k = (e) => { if (e.key === '/' && e.target.tagName !== 'INPUT') { e.preventDefault(); ref.current?.focus() } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const pick = (id) => { onPick(id); setQ(''); setOpen(false); ref.current?.blur() }
  return (
    <div className="iv-search">
      <Search size={15} aria-hidden="true" />
      <input ref={ref} value={q} placeholder="Search" aria-label="Search markets"
        onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) pick(list[0].id); if (e.key === 'Escape') ref.current?.blur() }} />
      {open && (
        <ul className="iv-pop" role="listbox">
          {list.map((x) => <li key={x.id} onMouseDown={() => pick(x.id)}><b>{x.code}</b><span>{x.name}</span><em>{x.group}</em></li>)}
          {!list.length && <li className="none">No match</li>}
        </ul>
      )}
    </div>
  )
}

function Account({ user, onSignOut, onEdit, onProfile }) {
  const email = user?.email
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  const [snd, setSnd] = useState(soundOn)
  const name = displayName(user)
  const initial = initials(user)
  const p = profileOf(user)
  const bg = { background: p.color }
  return (
    <div className="iv-acct" ref={box}>
      <button type="button" className="iv-avatar" style={bg} onClick={() => setOpen((o) => !o)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={open}>{initial}</button>
      {open && (
        <div className="iv-acct-pop" role="menu">
          <div className="iv-acct-id">
            <span className="iv-acct-av" style={bg} aria-hidden="true">{initial}</span>
            <span className="iv-acct-who">
              <b>{p.first_name ? `${p.first_name} ${p.last_name}` : name || 'Account'}</b>
              <small title={email}>{p.company ? `${p.company} · ${email}` : email}</small>
            </span>
          </div>
          <div className="iv-acct-sep" />
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onProfile() }}>
            <span className="iv-acct-ico"><UserRound size={15} /></span>Profile
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onEdit() }}>
            <span className="iv-acct-ico"><SlidersHorizontal size={15} /></span>Edit my topics
          </button>
          <Link role="menuitem" to="/polygon-intel" onClick={() => setOpen(false)}>
            <span className="iv-acct-ico"><ArrowUpRight size={15} /></span>About Polygon Intel
          </Link>
          <button type="button" role="menuitemcheckbox" aria-checked={snd} onClick={() => { setSound(!snd); setSnd(!snd); if (!snd) setTimeout(playTick, 0) }}>
            <span className="iv-acct-ico">{snd ? <Volume2 size={15} /> : <VolumeX size={15} />}</span>Sounds<em className="iv-acct-state">{snd ? 'On' : 'Off'}</em>
          </button>
          <div className="iv-acct-sep" />
          <button type="button" role="menuitem" className="iv-acct-out" onClick={onSignOut}>
            <span className="iv-acct-ico"><LogOut size={15} /></span>Sign out
          </button>
        </div>
      )}
    </div>
  )
}

// —— Overview ——

function Kpi({ id, data, onOpen }) {
  const s = data.series[id], meta = byId[id], q = quote(s)
  if (!q) return null
  const spark = s.data.slice(s.freq === 'monthly' ? -13 : -30)
  return (
    <button type="button" className="au-card iv-kpi" onClick={onOpen}>
      <span className="iv-kpi-top"><b>{meta.code}</b><em>{dfmt(q.last[0], s.freq)}</em></span>
      <span className="iv-kpi-v">{fmt(q.last[1], s.unit)}<small>{unitLabel(s.unit)}</small></span>
      <span className="iv-kpi-foot"><Chg v={q.chg} unit={s.unit} p={q.chgPct} /></span>
      <span className="iv-kpi-spark"><Spark data={spark} up={q.chg >= 0} w={120} h={28} /></span>
    </button>
  )
}

function Overview({ data, livePoly, go, interests, onEdit }) {
  const preds = data.predictions?.markets || []
  const L = useMemo(() => layoutFor(interests, data.series, preds), [interests, data.series, preds])
  const [pickId, setId] = useState(null)
  const id = L.chart.includes(pickId) ? pickId : L.chart[0]
  const s = data.series[id]
  const q = quote(s)
  const odds = L.odds.map((mid) => preds.find((m) => m.id === mid)).filter(Boolean)
  const venues = [...new Set(odds.map((m) => m.venue))].join(' · ')
  const bal = data.balance
  const cards = L.cards

  return (
    <div className="iv-stack">
      {L.topics.length > 0 && (
        <div className="iv-topics">
          <span>Your topics</span>
          {L.topics.length >= 9 ? <em>All topics</em> : L.topics.map((t) => <em key={t.id}>{t.label}</em>)}
          <button type="button" className="iv-link" onClick={onEdit}><SlidersHorizontal size={14} /> Edit</button>
        </div>
      )}
      <div className="iv-kpis" style={{ '--n': L.kpis.length }}>
        {L.kpis.map((k) => <Kpi key={k} id={k} data={data} onOpen={() => go({ v: 'markets', s: k })} />)}
      </div>

      <div className="iv-row iv-row-21">
        <Card title={byId[id].name} sub={s ? `${unitLabel(s.unit)} · ${s.freq}` : ''}
          action={<Seg value={id} onChange={setId} items={L.chart.map((k) => [k, byId[k].code])} />}>
          {q && (
            <div className="iv-big">
              <span className="iv-big-v">{fmt(q.last[1], s.unit)}</span>
              <Chg v={q.chg} unit={s.unit} p={q.chgPct} vs={q.vs} />
            </div>
          )}
          {s && <TermChart lines={[{ key: id, name: byId[id].name, data: cut(s.data, 12, s.freq === 'monthly') }]} unit={s.unit} monthly={s.freq === 'monthly'} up={(q?.chg ?? 0) >= 0} height={300} />}
          {s && <Insights s={s} id={id} compact />}
          <button type="button" className="iv-link" onClick={() => go({ v: 'markets', s: id })}>Open in Markets <ArrowRight size={15} /></button>
        </Card>

        <Card title="Market odds" sub={venues ? `${venues} · implied odds` : 'Implied odds'} action={<button type="button" className="iv-link" onClick={() => go({ v: 'odds' })}>All odds <ArrowRight size={15} /></button>}>
          <div className="iv-odds-mini">
            {odds.map((m) => <OddsMini key={m.id} m={m} live={livePoly.get(m.id)} />)}
            {!odds.length && <p className="iv-empty">No market data yet.</p>}
          </div>
        </Card>
      </div>

      <div className={`iv-row iv-row-${Math.min(3, cards.length)}`}>
        {cards.includes('stocks') && bal && (
          <Card title="US oil stocks" sub={`EIA · week to ${dfmt(bal.week)}`} action={<button type="button" className="iv-link" onClick={() => go({ v: 'balances' })}>Balances <ArrowRight size={15} /></button>}>
            <BalanceRows rows={bal.rows.filter((r) => r.group === 'Stocks').slice(0, 4)} />
          </Card>
        )}
        {cards.includes('storage') && data.storage && <GasStorage st={data.storage} />}
        {cards.includes('sentiment') && <SentimentCard data={data} go={go} />}
      </div>
    </div>
  )
}

function OddsMini({ m }) {
  const top = m.kind === 'ladder'
    ? { label: m.median != null ? `Implied ${m.unit === '%' ? '' : '$'}${m.median}${m.unit === '%' ? '%' : ''}` : m.below != null ? `Below ${m.unit === '%' ? '' : '$'}${m.below}${m.unit === '%' ? '%' : ''}` : `Above ${m.above}`, p: null }
    : m.rows[0]
  return (
    <a className="iv-om" href={m.url} target="_blank" rel="noopener noreferrer">
      <span className="iv-om-t">{m.title}</span>
      <span className="iv-om-r">
        <b>{top.label}</b>
        {top.p != null && <span className="iv-pill">{pp(top.p)}</span>}
      </span>
      {top.p != null && <span className="iv-bar"><i style={{ width: `${Math.max(2, top.p * 100)}%` }} /></span>}
    </a>
  )
}

function BalanceRows({ rows }) {
  return (
    <ul className="iv-brows">
      {rows.map((r) => (
        <li key={r.label}>
          <span>{r.label}</span>
          <b>{fmt(r.cur, r.unit === 'MMbbl' ? 'x' : 'kb/d')} <small>{r.unit}</small></b>
          <Chg v={r.chg} unit={r.unit === 'MMbbl' ? 'x' : 'kb/d'} />
        </li>
      ))}
    </ul>
  )
}

function GasStorage({ st }) {
  return (
    <Card title="US gas storage" sub={`EIA · week to ${dfmt(st.week)}`}>
      <div className="iv-big"><span className="iv-big-v">{fmt(st.stocks, 'kb/d')}</span><small className="iv-unit">Bcf</small><Chg v={st.net_change} unit="kb/d" vs="w/w" /></div>
      <div className="iv-bubbles">
        <span className="iv-bubble"><em>vs 5-yr avg</em><b className={sign(st.vs_five_year_pct)}>{pct(st.vs_five_year_pct, 1)}</b></span>
        <span className="iv-bubble"><em>vs year ago</em><b className={sign(st.vs_year_ago_pct)}>{pct(st.vs_year_ago_pct, 1)}</b></span>
      </div>
    </Card>
  )
}

function SentimentCard({ data, go }) {
  const s = data.series.umcsent, q = quote(s)
  if (!q) return null
  return (
    <Card title="Consumer sentiment" sub="University of Michigan · monthly" action={<button type="button" className="iv-link" onClick={() => go({ v: 'macro' })}>Macro <ArrowRight size={15} /></button>}>
      <div className="iv-big"><span className="iv-big-v">{fmt(q.last[1], s.unit)}</span><Chg v={q.chg} unit={s.unit} vs="m/m" /></div>
      <TermChart lines={[{ key: 'u', name: 'Sentiment', data: cut(s.data, 36, true) }]} unit={s.unit} monthly up={(q.chg ?? 0) >= 0} height={150} />
    </Card>
  )
}

// —— Markets ——
function Markets({ data, sel, go }) {
  const [range, setRange] = useState('1Y')
  const s = data.series[sel.id]
  const q = quote(s)
  const months = RANGES.find((r) => r[0] === range)[1]
  const monthly = s?.freq === 'monthly'
  const stats = useMemo(() => {
    if (!q) return null
    const yr = s.data.filter(([d]) => d >= back(q.last[0], 12)).map((p) => p[1])
    const hi = Math.max(...yr), lo = Math.min(...yr)
    const ago = (m) => { const v = at(s.data, back(q.last[0], m)); return v == null ? null : q.last[1] - v }
    return { hi, lo, avg: yr.reduce((a, b) => a + b, 0) / yr.length, pos: hi > lo ? (q.last[1] - lo) / (hi - lo) : 0.5, m1: ago(monthly ? 3 : 1), y1: ago(12) }
  }, [s, q, monthly])

  return (
    <div className="iv-row iv-row-mk">
      <Card title="Markets" sub="Select to chart" className="iv-list-card">
        {INSTRUMENTS.filter((g) => g.rows.some((r) => data.series[r.id])).map((g) => (
          <div key={g.group} className="iv-grp">
            <h3>{g.group}</h3>
            {g.rows.filter((r) => data.series[r.id]).map((r) => {
              const qs = quote(data.series[r.id])
              return (
                <button key={r.id} type="button" className={`iv-li${sel.id === r.id ? ' on' : ''}`} onClick={() => go({ s: r.id })}>
                  <span className="iv-li-n"><b>{r.code}</b>{r.note && <em>{r.note}</em>}</span>
                  <span className="iv-li-v">{qs ? fmt(qs.last[1], data.series[r.id].unit) : '—'}</span>
                  <span className={`iv-li-c ${sign(qs?.chg)}`}>{qs ? pct(qs.chgPct) : ''}</span>
                </button>
              )
            })}
          </div>
        ))}
      </Card>

      <div className="iv-stack">
        <Card className="iv-chart-card">
          {!q ? <p className="iv-empty">No data for {sel.name} at the last update.</p> : (
            <>
              <div className="iv-qhead">
                <div>
                  <span className="iv-tag">{sel.group}</span>
                  <h2 className="iv-qname">{sel.name}</h2>
                  <p className="iv-qsub">{s.label} · {unitLabel(s.unit) || 'index'} · {s.freq}{s.stale && <span className="iv-stale">Stale</span>}</p>
                </div>
                <div className="iv-qlast">
                  <span className="iv-big-v">{fmt(q.last[1], s.unit)}</span>
                  <Chg v={q.chg} unit={s.unit} p={q.chgPct} vs={q.vs} />
                  <em>{monthly ? 'Month of ' : ''}{dfmt(q.last[0], s.freq)}</em>
                </div>
              </div>
              <div className="iv-bubbles">
                <span className="iv-bubble"><em>52W high</em><b>{fmt(stats.hi, s.unit)}</b></span>
                <span className="iv-bubble"><em>52W low</em><b>{fmt(stats.lo, s.unit)}</b></span>
                <span className="iv-bubble"><em>52W avg</em><b>{fmt(stats.avg, s.unit)}</b></span>
                <span className="iv-bubble iv-bubble-range"><em>52W range</em><span className="iv-range"><i style={{ left: `${(stats.pos * 100).toFixed(1)}%` }} /></span></span>
                <span className="iv-bubble"><em>{monthly ? '3M' : '1M'} change</em><b className={sign(stats.m1)}>{pm(stats.m1, s.unit)}</b></span>
                <span className="iv-bubble"><em>1Y change</em><b className={sign(stats.y1)}>{pm(stats.y1, s.unit)}</b></span>
              </div>
              <div className="iv-chart-bar">
                <Seg value={range} onChange={setRange} items={RANGES.map(([r]) => [r, r])} />
                <ExportMenu what={sel.name} make={() => seriesExport({ s, meta: sel, stats, q })} />
              </div>
              <TermChart lines={[{ key: s.id, name: sel.name, data: cut(s.data, months, monthly) }]} unit={s.unit} monthly={monthly} up={(q.chg ?? 0) >= 0} height={360} />
            </>
          )}
        </Card>

        {q && <Insights s={s} id={sel.id} markets={data.predictions?.markets} onTech={() => go({ v: 'technicals', s: sel.id })} />}

        {q && (
          <div className="iv-row iv-row-2">
            <Card title="Recent values">
              <ul className="iv-hist">
                {s.data.slice(-8).reverse().map((p, i, arr) => {
                  const c = arr[i + 1] ? p[1] - arr[i + 1][1] : null
                  return <li key={p[0]}><span>{dfmt(p[0], s.freq)}</span><b>{fmt(p[1], s.unit)}</b><span className={`iv-li-c ${sign(c)}`}>{pm(c, s.unit)}</span></li>
                })}
              </ul>
            </Card>
            <Card title="Source">
              <p className="iv-src"><a href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.name} <ArrowUpRight size={14} /></a></p>
              {s.derived && <p className="iv-src-note">{s.derived}</p>}
              <p className="iv-src-note">Updated by the data job. The value is {s.freq === 'daily' ? 'an end-of-day price' : s.freq === 'weekly' ? 'a weekly reading' : 'a monthly average or reading'}.</p>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

// Three insights on the selected series, plus the market view when one is linked.
function Insights({ s, id, markets, compact, onTech }) {
  const list = useMemo(() => insights(s, id), [s, id])
  const mv = useMemo(() => marketView(id, markets), [id, markets])
  if (!list.length) return null
  const body = (
    <div className={`iv-ins${compact ? ' compact' : ''}`}>
      {list.map((x, i) => (
        <div key={x.k} className={`iv-ins-i ${x.tone}`} style={{ animationDelay: `${0.05 * i}s` }}>
          <span className="iv-ins-k"><i />{x.k}</span>
          <b>{x.h}</b>
          {!compact && <p>{x.t}</p>}
        </div>
      ))}
      {mv && !compact && (
        <a className="iv-ins-i mv" href={mv.url} target="_blank" rel="noopener noreferrer">
          <span className="iv-ins-k"><i />Market view · {mv.venue}</span>
          <b>{mv.title}</b>
          <p>{mv.text}</p>
        </a>
      )}
    </div>
  )
  if (compact) return body
  return (
    <Card title="Insights" sub="Computed from this series' own history. Not investment advice."
      action={onTech && <button type="button" className="iv-link" onClick={onTech}>Technical analysis <ArrowRight size={15} /></button>}>
      {body}
    </Card>
  )
}

// —— Balances ——
function Balances({ data }) {
  const b = data.balance
  if (!b) return <p className="iv-empty">The EIA weekly report did not load.</p>
  const groups = [['Stocks', 'Inventories, end of week'], ['Trade', 'Imports and exports, weekly average'], ['Supply', 'Production and refinery runs']]
  return (
    <div className="iv-stack">
      <div className="iv-row iv-row-3">
        {groups.map(([g, sub]) => (
          <Card key={g} title={g === 'Stocks' ? 'US oil stocks' : g === 'Trade' ? 'US crude trade' : 'US supply'} sub={`${sub} · week to ${dfmt(b.week)}`}>
            <table className="iv-tbl">
              <thead><tr><th>Series</th><th>Latest</th><th>w/w</th><th>Year ago</th></tr></thead>
              <tbody>
                {b.rows.filter((r) => r.group === g).map((r) => {
                  const u = r.unit === 'MMbbl' ? 'x' : 'kb/d'
                  return (
                    <tr key={r.label}>
                      <td>{r.label}<em>{r.unit}</em></td>
                      <td>{fmt(r.cur, u)}</td>
                      <td><span className={`iv-pill ${sign(r.chg)}`}>{pm(r.chg, u)}</span></td>
                      <td className="mut">{fmt(r.yearAgo, u)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        ))}
      </div>
      <div className="iv-row iv-row-3">
        {data.storage && <GasStorage st={data.storage} />}
        <Card title="Source" sub="Weekly">
          <p className="iv-src"><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} <ArrowUpRight size={14} /></a></p>
          <p className="iv-src"><a href={data.storage?.source.url} target="_blank" rel="noopener noreferrer">{data.storage?.source.name} <ArrowUpRight size={14} /></a></p>
          <p className="iv-src-note">The EIA publishes oil data on Wednesdays and gas storage on Thursdays. Stocks in millions of barrels; flows in thousands of barrels a day.</p>
        </Card>
      </div>
    </div>
  )
}

// —— Macro ——
const MACRO = [
  ['umcsent', 'Consumer sentiment'], ['mich_infl', 'Inflation expectations, 1 year'], ['us_gasoline', 'US retail gasoline'],
  ['fed_funds', 'Effective fed funds'], ['ust_2y', 'US 2-year yield'], ['ust_10y', 'US 10-year yield'],
  ['curve_2s10s', 'US 10Y minus 2Y'], ['can_10y', 'Canada 10-year yield'], ['cad_usd', 'USD/CAD'],
  ['eur_usd', 'EUR/USD'], ['usd_broad', 'Broad US dollar index'],
]
function Macro({ data, go }) {
  return (
    <div className="iv-grid">
      {MACRO.map(([id, title]) => {
        const s = data.series[id], q = quote(s)
        if (!q) return null
        const monthly = s.freq === 'monthly'
        return (
          <Card key={id} title={title} sub={`${s.freq} · ${dfmt(q.last[0], s.freq)}`} className="iv-mini"
            action={<button type="button" className="iv-icon-btn" onClick={() => go({ v: 'markets', s: id })} aria-label={`Open ${title} in Markets`}><ArrowUpRight size={16} /></button>}>
            <div className="iv-big"><span className="iv-big-v">{fmt(q.last[1], s.unit)}</span><small className="iv-unit">{unitLabel(s.unit)}</small><Chg v={q.chg} unit={s.unit} vs={q.vs} /></div>
            <TermChart lines={[{ key: id, name: title, data: cut(s.data, monthly ? 36 : 12, monthly) }]} unit={s.unit} monthly={monthly} up={(q.chg ?? 0) >= 0} height={150} />
          </Card>
        )
      })}
    </div>
  )
}

// —— Odds ——
function Odds({ data, livePoly }) {
  const ms = data.predictions?.markets || []
  const groups = ['Oil', 'Gas', 'Rates', 'Inflation', 'Growth'].map((g) => [g, ms.filter((m) => m.group === g)]).filter(([, l]) => l.length)
  if (!ms.length) return <p className="iv-empty">No prediction-market data yet.</p>
  return (
    <div className="iv-stack">
      {groups.map(([g, list]) => (
        <div key={g}>
          <h2 className="iv-sec">{g}</h2>
          <div className="iv-grid">
            {list.map((m) => <OddsCard key={m.id} m={m} live={livePoly.get(m.id)} />)}
          </div>
        </div>
      ))}
    </div>
  )
}

function OddsCard({ m, live }) {
  const rows = live || m.rows
  const closes = m.closes && new Date(m.closes).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <section className="au-card iv-card iv-odds">
      <header className="iv-odds-h">
        <span className={`iv-venue ${m.venue.toLowerCase()}`}>{m.venue}</span>
        {live && <span className="iv-live-dot" title="Refreshing live">Live</span>}
        <a href={m.url} target="_blank" rel="noopener noreferrer" className="iv-icon-btn" aria-label={`Open on ${m.venue}`}><ArrowUpRight size={16} /></a>
      </header>
      <h3>{m.title}</h3>
      {m.kind === 'ladder' && (
        <p className="iv-implied">
          {m.median != null ? <>Market-implied: <b>{m.unit === 'US$/bbl' || m.unit === 'US$/gal' ? '$' : ''}{m.median}{m.unit === '%' ? '%' : ''}</b></>
            : m.below != null ? <>Market sees it <b>below {m.unit === '%' ? `${m.below}%` : `$${m.below}`}</b></> : null}
        </p>
      )}
      <ul className="iv-orows">
        {rows.slice(0, m.kind === 'ladder' ? 7 : 5).map((r) => {
          const d = r.chg1d ?? (r.prev != null ? r.p - r.prev : null)
          return (
            <li key={r.label}>
              <span className="iv-orow-l">{r.label}</span>
              <span className="iv-bar"><i style={{ width: `${Math.max(1.5, r.p * 100)}%` }} /></span>
              <b>{pp(r.p)}</b>
              {d != null && Math.abs(d) >= 0.005 ? <span className={`iv-pill sm ${sign(d)}`}>{d > 0 ? '+' : ''}{Math.round(d * 100)}</span> : <span className="iv-pill sm fl">0</span>}
            </li>
          )
        })}
      </ul>
      <footer className="iv-odds-f">
        {closes && <span>Closes {closes}</span>}
        {m.volume ? <span>Volume ${Math.round(m.volume / 1000).toLocaleString()}k</span> : null}
      </footer>
    </section>
  )
}
