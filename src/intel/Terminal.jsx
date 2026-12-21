import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronDown, LogOut, RotateCcw, Search, SlidersHorizontal, UserRound, Volume2, VolumeX } from 'lucide-react'
import CA_ENERGY from './caEnergy.json'
import Tldr, { TldrCard } from './Tldr.jsx'

// Energy TLDR is switched off for now. Set to true to bring back the view, its menu entry and the Overview card.
const TLDR_ON = false
import { Block, Board, LayoutProvider, useLayout } from './layout.jsx'
import { useAuth } from './auth.jsx'
import Mark from '../components/Mark.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import TermChart, { Spark, fmt } from './TermChart.jsx'
import useNarrow from './useNarrow.js'
import { useLiveData, useSince, useHyperliquid } from './live.js'
import { applyHL, tradeDay } from './hl.js'
import { LEVELS } from './ta.js'
import { layoutFor } from './interests.js'
import { insights, marketView } from './insights.js'
import Onboarding from './Onboarding.jsx'
import ProfilePanel from './ProfilePanel.jsx'
import ExportMenu from './ExportMenu.jsx'
import Select from './Select.jsx'
import { seriesExport } from './exports.js'
import { CardExport, ExportScope, ViewExport, useExport } from './exportKit.jsx'
import { balanceSpec, compareSpec, curvesSpec, insightsSpec, instrumentsSpec, oddsSpec, quotesSpec, seriesSpec, seriesTableSpec, spreadsSpec, storageSpec } from './cardExports.js'
import TermsGate from './TermsGate.jsx'
import { LEGAL_VERSION } from '../lib/legal.js'
import { marketStatus } from './markets.js'
import Technicals from './Technicals.jsx'
import Cme from './Cme.jsx'
// the pipeline map carries its own base map (about 90 KB): load it when the view opens
const Pipelines = lazy(() => import('./Pipelines.jsx'))
const Wells = lazy(() => import('./Wells.jsx'))
const Egress = lazy(() => import('./Egress.jsx'))
import { liveCurves, liveSpreads } from './spreads.js'
import { deskFor, deskForSpread } from '../lib/links.js'
import { BookOpen } from 'lucide-react'
import { displayName, initials, profileOf, profileDone } from './profile.js'
import { ARRIVE_KEY } from './Login.jsx'
import { soundOn, setSound, playTick } from './sound.js'

// Polygon Intel terminal, in the research site's design language: floating
// pill nav, rounded cards with soft shadows, Plus Jakarta throughout.
// Views (?v=): overview, markets, technicals, fundamentals, egress, wells, cme, macro, odds.

// code: the plain name shown on screen. tick: the exchange code, shown small.
const CA_SECTORS = [...new Set(CA_ENERGY.map((r) => r.sector))]
const INSTRUMENTS = [
  { group: 'Crude oil', rows: [
    { id: 'wti_f1', code: 'WTI crude', tick: 'CL', name: 'WTI crude oil, front-month futures (NYMEX)' },
    { id: 'brent_f1', code: 'Brent crude', tick: 'BZ', name: 'Brent crude oil, front-month futures (NYMEX)' },
    { id: 'wcs', code: 'WCS Hardisty', name: 'Western Canadian Select at Hardisty', note: 'Monthly' },
    { id: 'wcs_cad', code: 'WCS in C$', name: 'Western Canadian Select at Hardisty, in Canadian dollars', note: 'Monthly' },
    { id: 'wti', code: 'WTI spot', name: 'WTI crude, Cushing spot', note: 'EIA' },
    { id: 'brent', code: 'Brent spot', name: 'Brent crude, Europe spot', note: 'EIA' },
  ] },
  { group: 'Refined products', rows: [
    { id: 'rb_f1', code: 'Gasoline', tick: 'RBOB', name: 'RBOB gasoline, front-month futures (NYMEX)' },
    { id: 'ho_f1', code: 'Diesel', tick: 'ULSD', name: 'Ultra-low sulphur diesel (heating oil), front-month futures (NYMEX)' },
    { id: 'us_gasoline', code: 'US pump price', name: 'US regular gasoline, retail', note: 'Weekly' },
  ] },
  { group: 'Spreads', rows: [
    { id: 'wcs_wti', code: 'WCS–WTI', name: 'WCS heavy differential to WTI', note: 'Monthly' },
    { id: 'hh_ab', code: 'Henry Hub–Alberta', name: 'Henry Hub minus Alberta gas, US$/MMBtu (stand-in for the AECO basis)', note: 'Monthly' },
    { id: 'ttf_hh', code: 'TTF–Henry Hub', name: 'Dutch TTF minus Henry Hub, front months, US$/MMBtu' },
    { id: 'brent_wti_f', code: 'Brent–WTI', name: 'Brent minus WTI, futures' },
    { id: 'crack_321f', code: '3-2-1 crack', name: 'Refining margin: 2 gasoline + 1 diesel vs 3 crude, futures' },
    { id: 'brent_wti', code: 'Brent–WTI spot', name: 'Brent minus WTI, spot', note: 'EIA' },
    { id: 'crack_321', code: '3-2-1 crack spot', name: 'Refining margin, New York Harbor spot', note: 'EIA' },
  ] },
  { group: 'Natural gas', rows: [
    { id: 'ng_f1', code: 'Natural gas', tick: 'NG', name: 'Henry Hub natural gas, front-month futures (NYMEX)' },
    { id: 'ttf_f1', code: 'European gas', tick: 'TTF', name: 'Dutch TTF natural gas, front-month futures (ICE Endex)' },
    { id: 'ab_gas', code: 'Alberta gas', name: 'Alberta natural gas price', note: 'Monthly' },
    { id: 'ab_gas_usd', code: 'Alberta gas in US$', name: 'Alberta natural gas price in US$/MMBtu', note: 'Monthly' },
    { id: 'ttf_usd', code: 'TTF in US$', name: 'Dutch TTF gas, front month, in US$/MMBtu' },
    { id: 'henry_hub', code: 'Henry Hub spot', name: 'Henry Hub natural gas, spot', note: 'EIA' },
  ] },
  ...CA_SECTORS.map((sec) => ({ group: sec === 'Index' ? 'Canadian energy stocks' : `Canadian stocks: ${sec.toLowerCase()}`, rows: CA_ENERGY.filter((r) => r.sector === sec).map((r) => ({ id: `eq_${r.id}`, code: r.code, tick: r.tick, name: sec === 'Index' ? r.name : `${r.name} (TSX)` })) })),
  { group: 'Currencies', rows: [
    { id: 'cad_usd', code: 'US dollar in C$', tick: 'USD/CAD', name: 'Canadian dollars per US dollar (Bank of Canada)' },
    { id: 'eur_usd', code: 'Euro in US$', tick: 'EUR/USD', name: 'US dollars per euro (ECB)' },
    { id: 'dxy', code: 'US dollar index', tick: 'DXY', name: 'US dollar index against six currencies (ICE)' },
    { id: 'usd_broad', code: 'Broad US dollar', name: 'Broad trade-weighted US dollar (Fed)' },
  ] },
  { group: 'Interest rates', rows: [
    { id: 'fed_funds', code: 'Fed funds rate', name: 'Effective federal funds rate' },
    { id: 'ust_2y', code: 'US 2-year yield', name: 'US Treasury 2-year yield' },
    { id: 'ust_10y', code: 'US 10-year yield', name: 'US Treasury 10-year yield' },
    { id: 'curve_2s10s', code: 'Yield curve', tick: '2s10s', name: 'US 10-year minus 2-year yield' },
    { id: 'can_10y', code: 'Canada 10-year yield', name: 'Government of Canada 10-year yield', note: 'Monthly' },
  ] },
  { group: 'Markets', rows: [
    { id: 'spx_f1', code: 'S&P 500', tick: 'ES', name: 'S&P 500 E-mini futures (CME)' },
    { id: 'vix', code: 'Volatility index', tick: 'VIX', name: 'Cboe VIX, expected S&P 500 volatility' },
    { id: 'fear', code: 'Fear gauge', name: 'Polygon fear gauge, 0 calm to 100 extreme fear', note: 'Ours' },
    { id: 'vix3m', code: '3-month volatility', tick: 'VIX3M', name: 'Cboe 3-month volatility index' },
    { id: 'vvix', code: 'Volatility of the VIX', tick: 'VVIX', name: 'Cboe VIX of VIX' },
    { id: 'gold_f1', code: 'Gold', tick: 'GC', name: 'Gold, front-month futures (COMEX)' },
  ] },
  { group: 'Sentiment', rows: [
    { id: 'umcsent', code: 'Consumer sentiment', name: 'University of Michigan consumer sentiment', note: 'Monthly' },
    { id: 'mich_infl', code: 'Inflation expectations', name: 'UMich 1-year inflation expectations', note: 'Monthly' },
  ] },
]
const ALL = INSTRUMENTS.flatMap((g) => g.rows.map((r) => ({ ...r, group: g.group })))
// Spreads and rates: a % change of a number near zero means nothing; show the change itself
// one list with ta.js (spreads, yields and anything that can reach zero), plus the VIX
const NO_PCT = new Set([...LEVELS, 'vix', 'vix3m', 'vvix', 'fear'])
// Search also finds views and topics
const VIEW_SEARCH = [
  ...(TLDR_ON ? [{ v: 'tldr', code: 'Energy TLDR', name: 'Morning brief, week in review and two-minute lessons on crude, gas, pipelines and refining', group: 'View' }] : []),
  { v: 'fundamentals', code: 'Fundamentals', name: 'Balances and pipelines: US oil stocks, Cushing, SPR, imports, exports, production, refinery runs, gas storage, Canadian pipeline map, egress', group: 'View' },
  { v: 'egress', code: 'Egress', name: 'Western Canadian egress: Mainline, Trans Mountain and Keystone throughput, apportionment, crude by rail, exports by PADD, daily WCS differential', group: 'View' },
  { v: 'wells', code: 'Wells', name: 'Montney well map: every Alberta and BC Montney well in 3D, benches, liquids yield, operators, new-well supply', group: 'View' },
  { v: 'odds', code: 'Odds', name: 'Prediction markets: Fed, CPI, recession, oil and gasoline odds', group: 'View' },
  { v: 'cme', code: 'CMA', name: 'WTI calendar-month average (CMA), forward months, strips, settlements and monthly contracts', group: 'View' },
  { v: 'technicals', code: 'Technicals', name: 'Signals, RSI, MACD, moving averages, backtests', group: 'View' },
  { v: 'macro', code: 'Macro', name: 'Rates, FX, sentiment, inflation expectations', group: 'View' },
  { v: 'overview', code: 'Live prices', name: 'Live futures, FX and yields; forward curves, backwardation, calendar spreads', group: 'View' },
]
const byId = Object.fromEntries(ALL.map((x) => [x.id, x]))

const VIEWS = [
  ['overview', 'Overview'],
  ['markets', 'Markets'],
  ['technicals', 'Technicals'],
  // balances and the pipeline map are one view: the physical side of the market
  ['fundamentals', 'Fundamentals'],
  ['egress', 'Egress'],
  ['wells', 'Wells'],
  ['cme', 'CMA'],
  ...(TLDR_ON ? [['tldr', 'Energy TLDR']] : []),
  // Outlook is switched off for now (Outlook.jsx keeps the code)
  ['macro', 'Macro'],
  ['odds', 'Odds'],
]
// Short labels for the phone's bottom bar
const DOCK = { overview: 'Home', technicals: 'Charts', fundamentals: 'Supply', tldr: 'TLDR' }
// old links still open the merged view
const ALIAS = { balances: 'fundamentals', pipelines: 'fundamentals' }
// The bar shows the views a desk opens daily; the rest sit under More
const MAIN = ['overview', 'markets', 'technicals']
const DOCK_MAIN = ['overview', 'markets', 'technicals']
const BLURB = { tldr: 'Morning briefs and two-minute lessons', fundamentals: 'Stocks, trade, storage and pipelines', egress: 'Pipeline use, apportionment, rail, WCS', wells: 'Montney wells in 3D, benches and supply', cme: 'Monthly average, forwards, settlements', macro: 'Rates, FX, inflation, the economy', odds: 'Prediction-market odds' }
const labelOf = (k) => VIEWS.find(([x]) => x === k)?.[1] || k

// "More" button with a small menu of the other views. When one of them is open it takes its name.
function MoreViews({ keys, view, go, short, up, className = '' }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  useEffect(() => setOpen(false), [view])
  const cur = keys.includes(view) ? view : null
  const name = (k) => (short && DOCK[k]) || labelOf(k)
  return (
    <div className={`iv-more ${className}${up ? ' up' : ''}`} ref={box}>
      <button type="button" className={cur ? 'on' : ''} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {cur ? name(cur) : 'More'}<ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="iv-more-pop" role="menu">
          {keys.map((k) => (
            <button key={k} type="button" role="menuitem" className={view === k ? 'on' : ''} onClick={() => { setOpen(false); go({ v: k }) }}>
              <b>{labelOf(k)}</b>{BLURB[k] && <small>{BLURB[k]}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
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
// yields and rate spreads move in basis points: +0.04 percentage points is +4.0 bp
const pm = (v, unit) => (v == null ? '—' : unit === '%' || unit === 'pp' ? `${v > 0 ? '+' : ''}${(v * 100).toFixed(1)} bp` : `${v > 0 ? '+' : ''}${fmt(v, unit)}`)
const pct = (v, d = 2) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(d)}%`)
const pp = (p) => (p == null ? '—' : `${(p * 100).toFixed(p < 0.01 && p > 0 ? 1 : 0)}%`)
const dfmt = (iso, freq) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', freq === 'monthly' ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' })
const unitLabel = (u) => (u === 'index' ? '' : u === 'pp' ? 'pts' : u)

// Last value and its change against the print before it. The label names that
// earlier date, so a gap over a holiday or a late source is never called "d/d".
function quote(s) {
  if (!s?.data?.length) return null
  const d = s.data
  const last = d[d.length - 1], prev = d.length > 1 ? d[d.length - 2] : null
  // live series: change against the previous settlement, as on a trading screen
  if (s.livePrev != null) {
    const c = last[1] - s.livePrev
    return { last, prev, chg: c, chgPct: s.livePrev && !NO_PCT.has(s.id) ? (c / Math.abs(s.livePrev)) * 100 : null, vs: 'vs settle' }
  }
  const chg = prev ? last[1] - prev[1] : null
  const vs = !prev ? '' : s.freq === 'monthly' ? 'm/m' : `vs ${dfmt(prev[0], s.freq)}`
  return { last, prev, chg, chgPct: prev && prev[1] && !NO_PCT.has(s.id) ? (chg / Math.abs(prev[1])) * 100 : null, vs }
}
const isNoPct = (id) => NO_PCT.has(id)

// How old a value is, in words, from an ISO time
function ago(iso) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 6e4)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 36) return `${h} h ago`
  return `${Math.round(h / 24)} days ago`
}
const AT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })

function Stale({ s }) {
  if (!s?.stale) return null
  return <span className="iv-stale" title={s.staleReason || 'Not updated by the last data run'}>Stale</span>
}

function greeting() {
  const h = +new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Edmonton' })
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

// —— small pieces ——
// neutral: a change with no good/bad colour (inventories: a build is not "up = good")
function Chg({ v, unit, p, vs, neutral }) {
  if (v == null) return null
  return (
    <span className={`iv-chg ${neutral ? 'fl' : sign(v)}`}>
      {v > 0 ? '▲' : v < 0 ? '▼' : '■'} {pm(v, unit)}{p != null && <> · {pct(p)}</>}{vs && <em> {vs}</em>}
    </span>
  )
}

// The text of a title that may be JSX
function plain(n) {
  if (n == null || typeof n === 'boolean') return ''
  if (typeof n === 'string' || typeof n === 'number') return String(n)
  if (Array.isArray(n)) return n.map(plain).join('')
  return plain(n.props?.children)
}

// exp: () => the card's export spec (cardExports.js). Every titled card can be saved as a picture;
// one with exp also as a formatted Excel workbook, PDF or CSV. noExport: no download button.
function Card({ title, sub, action, children, className = '', id, exp, noExport }) {
  const box = useRef(null)
  const dl = title && !noExport ? <CardExport box={box} make={exp} name={plain(title).replace(/\s*Live$/, '').trim()} /> : null
  return (
    <section id={id} ref={box} className={`au-card iv-card ${className}`}>
      {(title || action) && (
        <header className="iv-card-h">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p>{sub}</p>}
          </div>
          {dl ? <div className="iv-card-acts">{action}{dl}</div> : action}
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
  const { user, updateProfile } = useAuth()
  return <LayoutProvider user={user} updateProfile={updateProfile}><TerminalIn /></LayoutProvider>
}

function TerminalIn() {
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
  const { data: raw, failed, tick, livePoly } = useLiveData()
  const hl = useHyperliquid(raw?.live)
  const data = useMemo(() => withLive(applyHL(raw, hl)), [raw, hl])
  useSince(tick) // re-render each second so "x min ago" stays true
  const pv = params.get('v')
  const view = VIEWS.find(([k]) => k === (ALIAS[pv] || pv))?.[0] || 'overview'
  const sel = byId[params.get('s')] || byId.wti
  // a new view drops the other view's own settings (a selected pipeline, a CMA tab), so links stay clean
  const go = (next) => {
    const cur = Object.fromEntries(params)
    if (next.v && (ALIAS[next.v] || next.v) !== (ALIAS[cur.v] || cur.v)) { delete cur.pl; delete cur.hub; delete cur.tab; delete cur.d }
    const out = { ...cur, ...next }
    for (const k of Object.keys(out)) if (out[k] == null) delete out[k]
    setParams(out, { replace: false })
  }
  // Rows that scroll sideways (tab pickers, wide tables) fade at the edge that has more,
  // and a picker starts scrolled to its selected option.
  useEffect(() => {
    const mark = (el) => {
      const more = el.scrollWidth - el.clientWidth > 2
      el.classList.toggle('ovf-r', more && el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
      el.classList.toggle('ovf-l', more && el.scrollLeft > 2)
      if (more && !el.dataset.seen) { el.dataset.seen = '1'; const on = el.querySelector('.on'); if (on && el.classList.contains('iv-seg')) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2 }
    }
    document.querySelectorAll('.iv-seg, .cme-scroll, .pl-tbl-wrap').forEach(mark)
  })
  useEffect(() => {
    const on = (e) => { const el = e.target; if (el.classList?.contains('iv-seg') || el.classList?.contains('cme-scroll') || el.classList?.contains('pl-tbl-wrap')) { el.classList.toggle('ovf-l', el.scrollLeft > 2); el.classList.toggle('ovf-r', el.scrollLeft + el.clientWidth < el.scrollWidth - 2) } }
    document.addEventListener('scroll', on, true)
    return () => document.removeEventListener('scroll', on, true)
  }, [])
  // touch screens have no hover: tapping something that explains itself in a tooltip shows that text
  const [tapTip, setTapTip] = useState(null)
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return undefined
    let t
    const on = (e) => {
      const el = e.target.closest?.('[title]')
      if (!el || !el.closest('.iv') || el.closest('button, a, input, label, select, svg') || !el.title) { return }
      setTapTip(el.title); clearTimeout(t); t = setTimeout(() => setTapTip(null), 5000)
    }
    document.addEventListener('click', on)
    return () => { document.removeEventListener('click', on); clearTimeout(t) }
  }, [])
  // a new view opens at its top (unless a #card deep link is scrolling somewhere)
  const firstView = useRef(true)
  useEffect(() => {
    if (firstView.current) { firstView.current = false; return }
    if (!window.location.hash) window.scrollTo({ top: 0 })
  }, [view])
  // phones: the instrument list sits under the chart, so after a pick bring the chart back into view
  const selParam = params.get('s'), firstSel = useRef(true)
  useEffect(() => {
    if (firstSel.current) { firstSel.current = false; return }
    if (!window.matchMedia('(max-width: 980px)').matches) return
    const c = document.querySelector('.iv-chart-card')
    if (!c) return
    const top = c.getBoundingClientRect().top
    if (top < 60 || top > window.innerHeight * 0.6) window.scrollTo({ top: top + window.scrollY - 84, behavior: 'smooth' })
  }, [selParam])
  // deep links from the Desk: /intel?v=overview#spreads scrolls to that card once the data is in
  const hasData = Boolean(data)
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!hasData || !id) return
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [hasData, view])

  const viewBox = useRef(null)
  const genMin = data ? (Date.now() - Date.parse(data.generated)) / 6e4 : null
  const name = displayName(user)

  return (
    <div className="ix-theme iv">
      <div className="iv-bg" aria-hidden="true"><span className="au-blob au-blob-1" /><span className="au-blob au-blob-3" /></div>
      {arrive && <div className="iv-arrive" aria-hidden="true"><span><Mark size={72} /></span></div>}

      <header className="au-nav-wrap iv-nav-wrap">
        <nav className="au-nav iv-nav" aria-label="Polygon Intel">
          <Link to="/polygon-intel" className="au-brand iv-brand"><Mark size={22} /><span>Polygon</span><b>Intel</b></Link>
          <div className="iv-tabs" role="tablist">
            {VIEWS.filter(([k]) => MAIN.includes(k)).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => go({ v: k })}>{l}</button>
            ))}
            <MoreViews keys={VIEWS.map(([k]) => k).filter((k) => !MAIN.includes(k))} view={view} go={go} />
          </div>
          <div className="au-nav-end iv-nav-end">
            <SearchBox has={(id) => Boolean(data?.series?.[id]?.data?.length)} onPick={(id) => go({ v: 'markets', s: id })} onView={(v) => go({ v })} />
            <ThemeToggle />
            <Account user={user} onSignOut={signOut} onEdit={() => setEditing(true)} onProfile={() => setProfOpen(true)} />
          </div>
        </nav>
      </header>

      {tapTip && <button type="button" className="iv-taptip" role="status" onClick={() => setTapTip(null)}>{tapTip}</button>}
      <nav className="iv-dock" aria-label="Views">
        {VIEWS.filter(([k]) => DOCK_MAIN.includes(k)).map(([k, l]) => (
          <button key={k} type="button" aria-current={view === k ? 'page' : undefined} aria-label={l} className={view === k ? 'on' : ''} onClick={() => go({ v: k })}>{DOCK[k] || l}</button>
        ))}
        <MoreViews keys={VIEWS.map(([k]) => k).filter((k) => !DOCK_MAIN.includes(k))} view={view} go={go} short up />
      </nav>

      <ExportScope>
      <main className="iv-main">
        <div className={`iv-head${view === 'overview' ? '' : ' iv-head-sub'}`}>
          <div>
            <h1>{greeting()}{name ? `, ${name}` : ''}</h1>
            <Clock />
          </div>
          <div className="iv-head-r">
            <MarketPills />
            {data && <ViewExport key={view} label={VIEWS.find(([k]) => k === view)?.[1] || 'Intel'} box={viewBox} />}
            <span className={`iv-live${failed ? ' off' : genMin > 90 ? ' old' : ''}`}
              title={failed ? 'The data could not load.' : data ? `The data job last ran ${AT.format(new Date(data.generated))}. It runs every 15 minutes on weekdays and hourly overnight. Each value shows its own date.` : ''}>
              <i />{failed ? 'Offline' : data ? `Updated ${ago(data.generated)}` : 'Loading'}
            </span>
          </div>
        </div>

        <div ref={viewBox} className="iv-viewbox">
        {data && view === 'overview' && <Overview data={data} livePoly={livePoly} go={go} interests={interests} onEdit={() => setEditing(true)} />}
        {data && view === 'markets' && <Markets data={data} sel={sel} go={go} />}
        {data && view === 'technicals' && (() => {
          // trading signals only make sense on daily, traded prices: not policy rates or monthly averages
          const list = ALL.filter((x) => { const s = data.series[x.id]; return s?.data?.length && s.freq === 'daily' && !s.policy })
          return <Technicals data={data} list={list} sel={list.some((x) => x.id === sel.id) ? sel : byId.wti} go={go} Card={Card} groups={INSTRUMENTS.map((g) => g.group)} news={data.news?.items?.length > 0 ? <NewsCard news={data.news} about={list.some((x) => x.id === sel.id) ? sel : byId.wti} /> : null} />
        })()}
        {data && view === 'cme' && <Cme data={data} Card={Card} Seg={Seg} />}
        {data && view === 'fundamentals' && <Fundamentals data={data} go={go} />}
        {data && view === 'egress' && <Suspense fallback={<p className="iv-empty">Loading egress…</p>}><Egress data={data} Card={Card} Seg={Seg} go={go} /></Suspense>}
        {data && view === 'wells' && <Suspense fallback={<p className="iv-empty">Loading the well map…</p>}><Wells Card={Card} Seg={Seg} /></Suspense>}
        {data && view === 'tldr' && <Tldr Card={Card} go={go} open={params.get('d')} />}
        {data && view === 'macro' && <Macro data={data} go={go} />}
        {data && view === 'odds' && <Odds data={data} livePoly={livePoly} />}
        </div>

        <div className="iv-fine">
          <p><b>Not investment advice.</b> Polygon Intel gives general market information only. It is not a recommendation to buy, sell or hold
            any security, commodity or contract. Insights and technical signals are statistics and rules applied to past data, not forecasts. Prediction-market odds are what traders
            on those platforms price, not our view. Talk to a registered adviser before you act.</p>
          <Notes view={view} data={data} />
          <p className="iv-fine-links"><Link to="/disclaimer">Disclaimer</Link><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link></p>
        </div>
      </main>
      </ExportScope>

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

// Sources and notes for the view on screen, folded at the foot of every tab
const uniq = (list) => { const seen = new Set(); return list.filter((x) => x?.name && !seen.has(x.name) && seen.add(x.name)) }
const NOTES = {
  egress: ['Pipeline volumes are Canada Energy Regulator monthly figures, turned from thousand cubic metres a day into thousand barrels a day at 6.2898 barrels per cubic metre. Pipeline use is throughput over the capacity the operator had available that month. The three lines are the Mainline at ex-Gretna (all products), Trans Mountain (Burnaby, Sumas and Westridge) and Keystone at Haskett. Smaller lines such as Express and Milk River are not included.',
    'The Mainline cut is original less accepted nominations for the whole system, as a share of original nominations. A single line can be cut harder than the system.',
    'Daily WCS and WTI are what Alberta posts each week for the last 12 months. WCS is implied from futures, not an assessed physical price, and the WTI beside it can sit several dollars from the Cushing spot price. The long monthly series is the Alberta Economic Dashboard average.',
    'The files are read twice a week. The regulator publishes pipeline months about two to three months after they end.'],
  wells: ['Montney wells are Alberta wells with a production string in a Montney pool (Petrinex pool codes 0524xxx and 0525xxx) and BC wells with production from formation code 5000. Paths are directional surveys where the regulators have them; the rest are straight-line estimates.',
    'Alberta benches compare 12 points along each lateral with the Alberta Geological Survey Geological Framework of Alberta v4 elevation surfaces. BC wells sit outside those surfaces, so they are placed in the upper, middle or lower third between the Montney and Belloy tops picked in BC wells.',
    'Many Alberta gas wells report to effluent measurement batteries that meter the wet stream as gas, so their condensate is only measured at the gas plant. For those wells the liquids yield is each plant\'s pentanes-plus and condensate per unit of inlet gas over the last 12 months, carried back through the gathering systems by gas volume. It is an estimate, marked as such. BC does not publish plant volumes, so BC wells with no liquids at the well are shown as not reported rather than dry.',
    'Petrinex and the BC Energy Regulator withhold confidential wells, so the newest wells and months appear late. Operators are the current Alberta licensee and BC operator, rolled up through name changes and mergers.',
    'Gas plants: Alberta inlet and liquids are Petrinex receipts and processed pentanes-plus and condensate over the latest 12 months; each well is tied to the plant that takes most of its gas, traced from its battery through the gathering systems. BC inlet is the BC Energy Regulator facility receipts; BC does not publish which wells feed which plant. Plants are placed at the centre of their legal location.',
    'The data are rebuilt monthly, after the Petrinex reporting deadline.'],
  prices: ['Live futures, FX and yield quotes come from Yahoo Finance (futures delayed about 10 minutes), read every 15 minutes on weekdays.',
    'WTI, Brent, natural gas, diesel, gold, the S&P 500 and the euro then update every 3 seconds: the Yahoo price is moved by the change since then in the matching Hyperliquid contract, which trades around the clock. That is an estimate of the futures price, not an exchange quote.',
    'Spot prices from FRED and EIA lag about a week. Alberta data are monthly averages. Treasury, Bank of Canada and ECB rates are same-day official fixes.',
    'Spreads are worked out on this page from the live prices, leg by leg: Brent minus WTI, the cracks ((2 × RBOB + ULSD) × 42 ÷ 3 − WTI and the single-product cracks), TTF × EUR/USD ÷ 3.412 − Henry Hub, and calendar spreads off each live curve. A leg on the 3-second feed moves the spread every 3 seconds; gasoline, diesel and TTF legs are Yahoo quotes. The change shown is against the same formula at the prior settlements.',
    'Each value shows its own date; stale values are marked.'],
  technicals: ['Signals are rules applied to past daily prices, with a backtest for each. A rule with a short history or a weak record counts for less in the score.',
    'They describe the past. They are not forecasts.'],
  cme: ['Every figure is live. The front WTI month moves every 3 seconds (its Yahoo price moved by Hyperliquid) and every other month follows it: a month that traded today is its Yahoo price (about 10 minutes delayed, read every 15 minutes) moved with the front month since; a month with no trade today is its prior settle moved with the front month. How far each month moves per US$1 on the front is its own beta: the slope of its daily settle changes on the front month\'s over about three months. These are estimates, not exchange quotes.',
    'Daily settlements are the end-of-day contract prices Yahoo Finance carries for NYMEX. They track the official CME settlement and can differ from it by a cent or two. CME\'s own settlement pages do not allow automated reading, so the official file needs a CME data licence. Open interest is not in the free source.',
    'Yahoo lists every WTI month for about four years and a few months a year after that, to about eight years out. Months between two listed contracts are a straight line between them, marked Interpolated.',
    'Calendar-month average: each trading day prices on the prompt WTI contract, which rolls on the contract\'s last trading day. Forward months blend their two contracts by trading days.',
    'Expiry dates follow CME rules and US exchange holidays; a one-off exchange closure is not included.',
    'C$ values use live USD/CAD; one cubic metre is 6.2898 barrels.'],
  pipelines: ['Routes are simplified to the hubs and main bends; they are not survey routes. Capacities are approximate nameplate figures from operator and Canada Energy Regulator material, not current throughput or apportionment.',
    'Base map: Natural Earth (public domain).'],
  balances: ['The EIA publishes oil data on Wednesdays and gas storage on Thursdays. Stocks are in millions of barrels; flows in thousands of barrels a day.'],
  tldr: ['Briefs are written by an AI model from the data on this terminal and the headlines in the news card. Every figure is checked against that data before it is published. They are general market information, not advice.',
    'Lessons use example numbers, not market prices.'],
  odds: ['Odds are what traders on Kalshi and Polymarket price, not our view. Polymarket odds refresh live; Kalshi with each data run.'],
}
const EGRESS_SOURCES = [
  { name: 'Canada Energy Regulator, pipeline throughput, capacity and apportionment (Open Government Licence – Canada)', url: 'https://open.canada.ca/data/en/dataset/dc343c43-a592-4a27-8ee7-c77df56afb34' },
  { name: 'Canada Energy Regulator, crude oil exports by rail and by destination', url: 'https://www.cer-rec.gc.ca/en/data-analysis/energy-commodities/crude-oil-petroleum-products/statistics/' },
  { name: 'Alberta Treasury Board and Finance, WTI and WCS (Open Government Licence – Alberta)', url: 'https://open.alberta.ca/dataset/601d303a-b77b-4cb4-a23e-4f872b9bc96f' },
  { name: 'US Energy Information Administration, weekly petroleum data and monthly imports from Canada', url: 'https://www.eia.gov/petroleum/data.php' },
]
const WELL_SOURCES = [
  { name: 'Alberta Energy Regulator, ST37 list of wells and well geometry', url: 'https://www.aer.ca/data-and-performance-reports/statistical-reports/st37' },
  { name: 'Petrinex, Alberta public data (volumetrics, field and pool codes)', url: 'https://www.petrinex.ca/public-data/apd/' },
  { name: 'Alberta Geological Survey, Geological Framework of Alberta v4', url: 'https://ags.aer.ca/publications/all-publications/iam-017' },
  { name: 'BC Energy Regulator, well, survey, formation top, facility and production data', url: 'https://www.bc-er.ca/data-reports/data-centre/' },
  { name: 'Natural Resources Canada, Canada Base Map – Transportation (Open Government Licence – Canada)', url: 'https://natural-resources.canada.ca/maps-tools-and-publications/maps/canada-base-map' },
]
function Notes({ view, data }) {
  if (!data) return null
  const desk = (view === 'fundamentals' ? [...new Set([...deskFor({ view: 'pipelines' }), ...deskFor({ view: 'balances' })])] : deskFor({ view, tab: new URLSearchParams(window.location.search).get('tab') || 'month' })).slice(0, 6)
  const ser = (ids) => (ids ? ids.map((id) => data.series[id]) : Object.values(data.series)).filter((x) => x?.data?.length).map((x) => x.source)
  const fut = Object.values(data.futures || {}).map((f) => f.source)
  const src = uniq(
    view === 'cme' ? [...fut, data.settlements?.source, ...ser(['cad_usd'])]
      : view === 'fundamentals' ? [data.balance?.source, data.storage?.source, { name: 'Canada Energy Regulator: pipelines it regulates', url: 'https://www.cer-rec.gc.ca/en/data-analysis/facilities-we-regulate/' }, { name: 'Natural Earth (base map)', url: 'https://www.naturalearthdata.com/' }]
        : view === 'tldr' ? []
        : view === 'wells' ? WELL_SOURCES
        : view === 'egress' ? EGRESS_SOURCES
        : view === 'odds' ? (data.predictions?.markets || []).map((m) => ({ name: m.venue, url: m.venue === 'Kalshi' ? 'https://kalshi.com' : 'https://polymarket.com' }))
          : view === 'macro' ? ser(MACRO.map(([id]) => id))
            : [...ser(), ...fut])
  const notes = view === 'fundamentals' ? [...NOTES.balances, ...NOTES.pipelines] : [...(NOTES[view] || []), ...(['cme', 'odds', 'tldr', 'wells', 'egress'].includes(view) ? [] : NOTES.prices)]
  return (
    <details className="iv-notes">
      <summary>Sources and notes <ChevronDown size={15} /></summary>
      <div className="iv-notes-body">
        {src.length > 0 && <><h3>Sources</h3><ul>{src.map((x) => <li key={x.name}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.name} <ArrowUpRight size={12} /></a></li>)}</ul></>}
        <h3>Notes</h3>
        {notes.map((n) => <p key={n}>{n}</p>)}
        {desk.length > 0 && <><h3>Learn on the Desk</h3><ul>{desk.map((e) => <li key={e.slug}><Link to={`/desk/${e.slug}`}>{e.title}</Link></li>)}</ul></>}
      </div>
    </details>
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

function SearchBox({ onPick, onView, has }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    const pool = [...ALL.filter((x) => has(x.id)), ...VIEW_SEARCH.map((x) => ({ ...x, id: `view:${x.v}` }))]
    const words = t.split(/\s+/).filter(Boolean)
    return (t ? pool.filter((x) => words.every((w) => `${x.code} ${x.tick || ''} ${x.name} ${x.group}`.toLowerCase().includes(w))) : pool.filter((x) => !x.v)).slice(0, 8)
  }, [q, has])
  useEffect(() => {
    const k = (e) => { if (e.key === '/' && e.target.tagName !== 'INPUT') { e.preventDefault(); ref.current?.focus() } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const pick = (id) => { if (id.startsWith('view:')) onView(id.slice(5)); else onPick(id); setQ(''); setOpen(false); ref.current?.blur() }
  return (
    <label className="iv-search">
      <Search size={15} aria-hidden="true" />
      <input ref={ref} value={q} placeholder="Search" aria-label="Search markets"
        onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) pick(list[0].id); if (e.key === 'Escape') ref.current?.blur() }} />
      {open && (
        <ul className="iv-pop" role="listbox">
          {list.map((x) => <li key={x.id} onMouseDown={() => pick(x.id)}><b>{x.code}</b><span>{x.name}</span><em>{x.tick || x.group}</em></li>)}
          {!list.length && <li className="none">No match</li>}
        </ul>
      )}
    </label>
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

// —— Live prices (Yahoo Finance quotes, refreshed by the data job) ——
// Series that come from the same Yahoo contract take the live price as their
// latest point, so charts, insights and technicals are current too.
const MERGE = { wti_f1: 'wti', brent_f1: 'brent', ng_f1: 'ng', rb_f1: 'rb', ho_f1: 'ho', dxy: 'dxy', gold_f1: 'gold', spx_f1: 'spx', ttf_f1: 'ttf', vix: 'vix', ...Object.fromEntries(CA_ENERGY.map((r) => [`eq_${r.id}`, r.id])) }
// Other series show the live quote beside their own (different source) value
const LIVE_TAG = { wti: 'wti', brent: 'brent', henry_hub: 'ng', cad_usd: 'cad', eur_usd: 'eur', ust_10y: 'us10y', us_gasoline: 'rb' }
const fresh = (q) => q && !q.stale && q.price != null && q.time && Date.now() - Date.parse(q.time) < 4 * 864e5

function withLive(raw) {
  if (!raw?.live) return raw
  const series = { ...raw.series }
  // The daily bar a live price belongs to is the CME trade date (a trade after 18:00 ET is the next day's).
  // An estimate from a later session never touches the bar of the session its Yahoo price came from, so
  // a settled close is not overwritten and a weekend or holiday gets no bar.
  const put = (id, price, time, hl = null) => {
    const s = series[id]
    if (!s?.data?.length) return
    if (hl && tradeDay(hl.baseTime) !== tradeDay(time)) return
    const d = s.data.slice(), last = d.at(-1)[0], day = tradeDay(hl ? hl.baseTime : time)
    if (day < last) return
    if (day === last) d[d.length - 1] = [last, price]
    else d.push([day, price])
    series[id] = { ...s, data: d, liveAt: time, liveHL: hl, asOf: d.at(-1)[0], stale: false, livePrev: prevSettle ?? null }
  }
  let prevSettle = null
  for (const [id, q] of Object.entries(MERGE)) if (fresh(raw.live[q])) { prevSettle = raw.live[q].prev; put(id, raw.live[q].price, raw.live[q].time, raw.live[q].hl) }
  prevSettle = null
  // Spreads are formulas over the live prices (spreads.js): the latest point of each spread series is
  // the formula on its legs as they stand now, so a spread moves whenever a leg does.
  const curves = liveCurves(raw), spreads = liveSpreads(raw, curves)
  for (const sp of spreads) if (sp.series) put(sp.series, Math.round(sp.value * 100) / 100, sp.newest, sp.hlRef)
  return { ...raw, series, curves, spreads }
}

const settleAt = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })
const STRIP = ['wti', 'brent', 'ng', 'rb', 'ho', 'cad', 'us10y', 'dxy', 'vix']
const SERIES_OF = { wti: 'wti_f1', brent: 'brent_f1', ng: 'ng_f1', rb: 'rb_f1', ho: 'ho_f1', cad: 'cad_usd', us10y: 'ust_10y', dxy: 'dxy', eur: 'eur_usd', gold: 'gold_f1', spx: 'spx_f1', ttf: 'ttf_f1', vix: 'vix', fear: 'fear', xeg: 'eq_xeg' }

function LiveStrip({ data, go }) {
  const box = useRef(null)
  const live = data.live || {}
  const list = STRIP.map((k) => live[k]).filter((q) => q?.price != null)
  if (!list.length) return <ImpliedStrip implied={data.implied} series={data.series} />
  const newest = list.map((q) => q.time).filter(Boolean).sort().at(-1)
  const hlNames = list.filter((q) => q.hl).map((q) => q.code)
  const anyHL = hlNames.length > 0
  return (
    <section className="iv-livestrip" aria-label="Live prices" ref={box}>
      <header><b><i />Live prices</b><CardExport box={box} name="Live prices" make={() => quotesSpec(list)} /><span>{anyHL ? `${hlNames.join(', ')}: every 3 seconds (Yahoo price moved by Hyperliquid) · others Yahoo, about 10–20 minutes` : 'Futures delayed about 10 minutes · FX and yields near real time'} · {newest ? `updated ${ago(newest)}` : ''}</span></header>
      <div className={`iv-livegrid iv-livegrid-${list.length + (data.series?.fear?.data?.length ? 1 : 0) >= 10 ? 10 : list.length === 9 ? 9 : 8}`}>
        {list.map((q) => {
          const old = !fresh(q) || Date.now() - Date.parse(q.time) > 36e5 * 3
          const unit = q.unit === 'index' ? '' : q.unit
          return (
            <button key={q.id} type="button" className={`au-card iv-livecard${old ? ' old' : ''}`} onClick={() => go({ v: 'markets', s: SERIES_OF[q.id] })}
              title={q.hl
                ? `${q.name}. Estimate: Yahoo ${q.hl.base} at ${settleAt(q.hl.baseTime)}, moved by Hyperliquid ${q.hl.coin} (${q.hl.anchor} → ${q.hl.mid}). Change against the previous settlement ${q.prev ?? '—'}.`
                : `${q.name} (${q.symbol}${q.exchange ? `, ${q.exchange}` : ''}). Last trade ${q.time ? settleAt(q.time) : '—'}. Change against the previous settlement ${q.prev ?? '—'}.`}>
              <span className="iv-kpi-top"><b>{q.code}</b>{q.hl ? <em className="iv-hl"><i />Live</em> : <em>{q.time && (!newest || Math.abs(Date.parse(q.time) - Date.parse(newest)) > 9e5) ? ago(q.time) : ''}</em>}</span>
              {q.tick && <span className="iv-tick-line">{q.tick}</span>}
              <span className="iv-kpi-v">{fmt(q.price, q.unit)}<small>{unit}</small></span>
              <span className="iv-live-meta">
                <Chg v={q.chg} unit={q.unit} p={q.unit === '%' || NO_PCT.has(q.id) ? null : q.chgPct} />
              </span>
              {q.low != null && q.high != null && <span className="iv-live-meta mut"><span>Day {fmt(q.low, q.unit)}–{fmt(q.high, q.unit)}</span></span>}
              {q.path?.length > 2 && <span className="iv-kpi-spark"><Spark data={q.path} up={(q.chg ?? 0) >= 0} w={120} h={24} /></span>}
            </button>
          )
        })}
        <FearCard s={data.series?.fear} go={go} />
      </div>
    </section>
  )
}

// Polygon fear gauge: percentile ranks of VIX, VIX/VIX3M, VVIX and the S&P 500 gap to its 125-day average
function FearCard({ s, go }) {
  const d = s?.data
  if (!d?.length) return null
  const [t, v] = d.at(-1), prev = d.at(-2)?.[1]
  const chg = prev != null ? Math.round((v - prev) * 10) / 10 : null
  const parts = (s.parts || []).map((p) => `${p.name} ${p.value}${p.unit || ''} (${p.pct}th percentile)`).join('; ')
  return (
    <button type="button" className="au-card iv-livecard iv-fearcard" onClick={() => go({ v: 'markets', s: 'fear' })}
      title={`Polygon fear gauge, ${t}: ${v} of 100, ${s.band || ''}. Average one-year percentile rank of: ${parts}. 0 = calm, 100 = extreme fear.`}>
      <span className="iv-kpi-top"><b>Fear gauge</b><em>{s.band || ''}</em></span>
      <span className="iv-tick-line">Polygon, 0 to 100</span>
      <span className="iv-kpi-v">{v.toFixed(0)}<small>/100</small></span>
      <span className="iv-fearbar" aria-hidden="true"><i style={{ left: `${Math.max(0, Math.min(100, v))}%` }} /></span>
      <span className="iv-live-meta">{chg != null && <Chg v={chg} unit="index" p={null} neutral />}</span>
      {d.length > 5 && <span className="iv-kpi-spark"><Spark data={d.slice(-30)} up={(chg ?? 0) <= 0} w={120} h={24} /></span>}
    </button>
  )
}

// Fallback when the live quotes did not load: Kalshi price ladders' median
function ImpliedStrip({ implied, series }) {
  const list = ['wti', 'brent', 'ng'].map((k) => implied?.[k]).filter((v) => v?.price != null)
  if (!list.length) return null
  const CODE = { wti: 'WTI', brent: 'Brent', ng: 'Henry Hub' }, SPOT = { wti: 'wti', brent: 'brent', ng: 'henry_hub' }
  return (
    <section className="iv-livestrip" aria-label="Market-implied prices">
      <header><b><i />Market-implied prices</b><span>Live quotes did not load; these are the medians of Kalshi price ladders</span></header>
      <div className="iv-livegrid">
        {list.map((v) => {
          const sp = series[SPOT[v.id]]?.data?.at(-1)
          return (
            <a key={v.id} className="au-card iv-livecard" href={v.url} target="_blank" rel="noopener noreferrer">
              <span className="iv-kpi-top"><b>{CODE[v.id]}</b><em>{v.contract || 'front month'}</em></span>
              <span className="iv-kpi-v">{v.price.toFixed(v.id === 'ng' ? 3 : 2)}<small>{v.unit}</small></span>
              <span className="iv-live-meta"><span>50% range {v.lo}–{v.hi}</span></span>
              <span className="iv-live-meta mut"><span>Read {ago(v.asOf)} · settles {settleAt(v.settles)}</span>{sp && <span>Spot {fmt(sp[1], v.unit)} on {dfmt(sp[0])}</span>}</span>
            </a>
          )
        })}
      </div>
    </section>
  )
}

// Forward curve: next 12 contracts, live, against the prior settle and a week ago, with live calendar spreads
function CurveCard({ futures, curves, spreads }) {
  const keys = ['wti', 'brent', 'brent_ice', 'ng'].filter((k) => futures?.[k]?.points?.length >= 2)
  const [k, setK] = useState(null)
  const narrow = useNarrow()
  const id = keys.includes(k) ? k : keys[0]
  if (!id) return null
  const c = futures[id], lc = curves?.[id]
  // live prices where the live curve built (spreads.js), the data job's prices otherwise; the full WTI curve is on the CMA view
  const pts = (lc?.points || c.points).slice(0, 12).map((p) => ({ ...p, now: p.live ?? p.price }))
  const NAME = { wti: 'WTI crude', brent: 'Brent crude', brent_ice: 'ICE Brent', ng: 'Natural gas' }
  const W = narrow ? 560 : 1100, H = narrow ? 300 : 250, P = { l: 30, r: narrow ? 64 : 70, t: 14, b: 30 }
  const vals = pts.flatMap((p) => [p.now, p.weekAgo, lc ? p.settle : null]).filter((v) => v != null)
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.12 || 1
  const y = (v) => P.t + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (H - P.t - P.b)
  const x = (i) => P.l + (i / Math.max(1, pts.length - 1)) * (W - P.l - P.r)
  const path = (f) => pts.map((p, i) => (f(p) == null ? null : `${x(i).toFixed(1)},${y(f(p)).toFixed(1)}`)).filter(Boolean).join(' L')
  const cal = (spreads || []).filter((sp) => sp.cal === id)
  const sp = c.spreads || {}
  const s1 = pts.length > 1 ? pts[0].now - pts[1].now : null
  // the front spread decides the label; M1 against the last contract flips with the season for gas
  const shape = s1 == null ? null : s1 > 0 ? 'backwardation' : s1 < 0 ? 'upward sloping' : 'flat'
  return (
    <Card id="curve" exp={() => curvesSpec(futures, curves, spreads, id)} title={<>Forward curve <Stale s={c} />{lc?.hl && <em className="iv-hl iv-hl-t"><i />Live</em>}</>} sub={`${c.name || NAME[id]} · ${pts.length} contracts ${shape ? ` · front spread: ${shape}` : ''}${lc ? ` · ${lc.hl ? 'every month moves with the live front' : lc.time ? `prices ${ago(lc.time)}` : ''}` : c.asOf ? ` · ${String(c.asOf).length === 10 ? `settles to ${dfmt(c.asOf)}` : ago(c.asOf)}` : ''}`}
      action={<Seg value={id} onChange={setK} items={keys.map((x2) => [x2, NAME[x2]])} />}>
      <svg viewBox={`0 0 ${W} ${H}`} className="iv-curve" role="img" aria-label={`${NAME[id]} forward curve`}>
        {[0, 0.5, 1].map((f) => { const v = lo - pad + f * (hi - lo + 2 * pad); return <g key={f}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="grid" /><text x={W - P.r + 6} y={y(v) + 4} className="ax">{fmt(v, c.unit)}</text></g> })}
        {pts.some((p) => p.weekAgo != null) && <path d={`M${path((p) => p.weekAgo)}`} className="wk" />}
        <path d={`M${path((p) => p.now)}`} className="now" />
        {pts.map((p, i) => <circle key={p.contract} cx={x(i)} cy={y(p.now)} r="3.5" className="now-dot"><title>{`${p.contract}: ${fmt(p.now, c.unit)}${p.settle != null ? ` (settle ${fmt(p.settle, c.unit)})` : ''}${p.weekAgo != null ? ` (week ago ${fmt(p.weekAgo, c.unit)})` : ''}${p.basis === 'model' ? ' · no trade today: settle moved with the front month' : ''}`}</title></circle>)}
        {pts.map((p, i) => (i % Math.ceil(pts.length / (narrow ? 4 : 6)) === 0 ? <text key={`l${i}`} x={x(i)} y={H - 8} className="ax" textAnchor="middle">{String(p.contract).replace(/ 20(\d\d)$/, " '$1")}</text> : null))}
      </svg>
      <div className="iv-curve-key"><span><i className="now" />{lc ? 'Live' : 'Today'}</span>{pts.some((p) => p.weekAgo != null) && <span><i className="wk" />A week ago</span>}</div>
      <div className="iv-bubbles">
        {cal.length > 0
          ? cal.map((x2) => (
            <span key={x2.id} className="iv-bubble" title={`${x2.formula}${x2.settle != null ? ` · at the prior settle ${pm(x2.settle, c.unit)}` : ''}`}>
              <em>{x2.note.startsWith('M1') ? x2.note : x2.name.replace(/^(WTI|Brent|Henry Hub) /, '')}</em><b>{pm(x2.value, c.unit)}</b>
              {x2.chg != null && <small className={sign(x2.chg)}>{pm(x2.chg, c.unit)}</small>}
            </span>
          ))
          : <>
            <span className="iv-bubble"><em>M1–M2</em><b>{pm(sp.m1m2 ?? s1, c.unit)}</b></span>
            {sp.m1m6 != null && <span className="iv-bubble"><em>M1–M6</em><b>{pm(sp.m1m6, c.unit)}</b></span>}
            {sp.m1m12 != null && <span className="iv-bubble"><em>M1–M12</em><b>{pm(sp.m1m12, c.unit)}</b></span>}
          </>}
        <span className="iv-bubble"><em>Front ({pts[0].contract})</em><b>{fmt(pts[0].now, c.unit)}</b></span>
      </div>
      <p className="iv-src-note"><a href={c.source?.url} target="_blank" rel="noopener noreferrer">{c.source?.name}</a>. Spreads are near minus far, from the live prices: above zero is backwardation. The small figure is the change from the same spread at the prior settlements.</p>
      <DeskLinks list={deskFor({ view: 'overview' }).filter((e) => /curve|calendar/i.test(e.title))} />
    </Card>
  )
}

// Links to the Desk explainers behind a view, a series or a spread
function DeskLinks({ list, label = 'Learn on the Desk' }) {
  const xs = (list || []).filter(Boolean)
  if (!xs.length) return null
  return (
    <p className="iv-desk">
      <BookOpen size={14} aria-hidden="true" /><span>{label}:</span>
      {xs.map((e, i) => <span key={e.slug}>{i > 0 && <i className="iv-desk-sep"> · </i>}<Link to={`/desk/${e.slug}`}>{e.title}</Link></span>)}
    </p>
  )
}

// Live spreads: every row is a formula over the live prices above, re-run on each tick
const BASIS = { live: 'live', quoted: 'traded today', model: 'settle moved with the front' }
function SpreadsCard({ spreads, go }) {
  const [open, setOpen] = useState(null)
  if (!spreads?.length) return null
  const groups = ['Crude', 'Products', 'Gas'].map((g) => [g, spreads.filter((x) => x.group === g)]).filter(([, l]) => l.length)
  const anyHl = spreads.some((x) => x.hl)
  return (
    <Card id="spreads" exp={() => spreadsSpec(spreads)} title={<>Live spreads{anyHl && <em className="iv-hl iv-hl-t"><i />Live</em>}</>} sub="Worked out here from the live prices on this page, leg by leg. The change is against the same formula at the prior settlements.">
      <div className="iv-spreads">
        {groups.map(([g, list]) => (
          <div key={g} className="iv-spread-g">
            <h3>{g}</h3>
            {list.map((x) => (
              <div key={x.id} className={`iv-spread${open === x.id ? ' open' : ''}`}>
                <button type="button" className="iv-spread-r" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)}>
                  <span className="iv-spread-n"><b>{x.name}</b><em>{x.note}</em></span>
                  <span className="iv-spread-v">{x.level ? fmt(x.value, x.unit) : pm(x.value, x.unit)}{x.hl && <i className="iv-spread-dot" title="At least one leg is on the 3-second feed" />}</span>
                  <span className={`iv-pill sm ${sign(Math.round((x.chg ?? 0) * 1000))}`}>{x.chg == null ? '—' : pm(x.chg, x.unit)}</span>
                </button>
                {open === x.id && (
                  <div className="iv-spread-d">
                    <p><code>{x.formula}</code> = <b>{fmt(x.value, x.unit)}</b> {x.unit}</p>
                    <ul>
                      {x.legs.map((l) => <li key={l.code}><span>{l.code}</span><b>{fmt(l.price, l.unit || x.unit)}</b><em>{l.basis ? BASIS[l.basis] : l.hl ? 'live, 3 seconds' : l.time ? `Yahoo, ${ago(l.time)}` : ''}</em></li>)}
                    </ul>
                    {x.settle != null && <p className="mut">At the prior settlements: {x.level ? fmt(x.settle, x.unit) : pm(x.settle, x.unit)}</p>}
                    <span className="iv-spread-acts">
                      {x.series && <button type="button" className="iv-link" onClick={() => go({ v: 'markets', s: x.series })}>History <ArrowRight size={14} /></button>}
                      {deskForSpread(x.id) && <Link className="iv-link" to={`/desk/${deskForSpread(x.id).slug}`}><BookOpen size={14} /> How it works</Link>}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="iv-src-note">WTI, Brent and Henry Hub front months move every 3 seconds while Globex is open; gasoline, diesel, TTF and the euro are Yahoo quotes (futures about 10 to 20 minutes behind). A month that has not traded today is its prior settle moved with the front month. Tap a spread for its formula and legs.</p>
      <DeskLinks list={['crack_321', 'brent_wti', 'ttf_hh', 'wti_m1m2'].map(deskForSpread)} />
    </Card>
  )
}

// —— Overview ——

function Kpi({ id, data, onOpen }) {
  const s = data.series[id], meta = byId[id], q = quote(s)
  if (!q) return null
  const spark = s.data.slice(s.freq === 'monthly' ? -13 : -30)
  return (
    <button type="button" className="au-card iv-kpi" onClick={onOpen}>
      <span className="iv-kpi-top"><b title={meta.name}>{meta.code}</b><em>{s.freq === 'monthly' ? '' : 'as of '}{dfmt(q.last[0], s.freq)}</em></span>
      <span className="iv-kpi-v">{fmt(q.last[1], s.unit)}<small>{unitLabel(s.unit)}</small></span>
      <span className="iv-kpi-foot"><Chg v={q.chg} unit={s.unit} p={q.chgPct} /><Stale s={s} /></span>
      <span className="iv-kpi-spark"><Spark data={spark} up={q.chg >= 0} w={120} h={28} /></span>
    </button>
  )
}

// The KPI row has no header: it goes into the view's workbook and picture
function KpiRow({ kpis, data, go }) {
  const box = useRef(null)
  const make = () => seriesTableSpec(kpis.map((k) => ({ name: byId[k]?.name || k, s: data.series[k] })), 'Key prices')
  useExport(true, { node: () => box.current, name: () => 'Key prices', make: () => ({ title: 'Key prices', ...make() }) })
  return (
    <div className="iv-kpis" ref={box} style={{ '--n': Math.max(kpis.length, 4) }}>
      {kpis.map((k) => <Kpi key={k} id={k} data={data} onOpen={() => go({ v: 'markets', s: k })} />)}
    </div>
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
  // the live strip already shows these; keep the KPI row for the rest
  const inStrip = new Set(STRIP.filter((q) => data.live?.[q]?.price != null).map((q) => SERIES_OF[q]))
  const kpis = L.kpis.filter((k) => !inStrip.has(k))
  const LB = useLayout()

  const pins = LB.layout.pins.map((key) => [key, pinCard(key, { data, go, livePoly })]).filter(([, c]) => c)
  return (
    <div className="iv-stack">
      {L.topics.length > 0 && (
        <div className="iv-topics">
          <span>Your topics</span>
          {L.topics.length >= 9 ? <em>All topics</em> : L.topics.map((t) => <em key={t.id}>{t.label}</em>)}
          <button type="button" className="iv-link" onClick={onEdit}><SlidersHorizontal size={14} /> Edit</button>
        </div>
      )}
      <Board view="overview">
        <Block id="strip" title="Live prices" span={12}><LiveStrip data={data} go={go} /></Block>
        {kpis.length > 0 && <Block id="kpis" title="Key numbers" span={12}><KpiRow kpis={kpis} data={data} go={go} /></Block>}
        <Block id="chart" title="Main chart" span={8}>
          <Card title={<>{byId[id].name} <Stale s={s} /></>} sub={s ? `${unitLabel(s.unit)} · ${s.freq} · as of ${dfmt(s.data.at(-1)[0], s.freq)}` : ''}
            exp={s ? () => seriesSpec(s, byId[id].name) : undefined}
            action={<Seg value={id} onChange={setId} items={L.chart.map((k) => [k, byId[k].code])} />}>
            {q && (
              <div className="iv-big">
                <span className="iv-big-v">{fmt(q.last[1], s.unit)}</span>
                <Chg v={q.chg} unit={s.unit} p={q.chgPct} vs={q.vs} />
              </div>
            )}
            {s && <TermChart lines={[{ key: id, name: byId[id].name, data: cut(s.data, 12, s.freq === 'monthly') }]} unit={s.unit} monthly={s.freq === 'monthly'} up={(q?.chg ?? 0) >= 0} height={300} />}
            {s && <Insights s={s} id={id} live={data.implied} compact />}
            <button type="button" className="iv-link" onClick={() => go({ v: 'markets', s: id })}>Open in Markets <ArrowRight size={15} /></button>
          </Card>
        </Block>
        {TLDR_ON && <Block id="tldr" title="Energy TLDR" span={12}><TldrCard Card={Card} go={go} /></Block>}
        {data.news?.items?.length > 0 && <Block id="news" title="Energy news" span={4}><NewsCard news={data.news} /></Block>}
        <Block id="spreads" title="Spreads" span={12}><SpreadsCard spreads={data.spreads} go={go} /></Block>
        {data.futures && <Block id="curve" title="Forward curve" span={12}><CurveCard futures={data.futures} curves={data.curves} spreads={data.spreads} /></Block>}
        <Block id="odds" title="Market odds" span={6}>
          <Card title="Market odds" sub={venues ? `${venues} · implied odds` : 'Implied odds'} exp={odds.length ? () => oddsSpec(odds, (mid) => livePoly.get(mid)) : undefined} action={<button type="button" className="iv-link" onClick={() => go({ v: 'odds' })}>All odds <ArrowRight size={15} /></button>}>
            <div className="iv-odds-mini">
              {odds.map((m) => <OddsMini key={m.id} m={m} live={livePoly.get(m.id)} />)}
              {!odds.length && <p className="iv-empty">No market data yet.</p>}
            </div>
          </Card>
        </Block>
        {data.series.umcsent && <Block id="sentiment" title="Consumer sentiment" span={6}><SentimentCard data={data} go={go} /></Block>}
        {bal && (
          <Block id="stocks" title="US oil stocks" span={6}>
            <Card title={<>US oil stocks <Stale s={bal} /></>} sub={`EIA weekly · week to ${dfmt(bal.week)} · next report Wed 10:30 am ET`} exp={() => balanceSpec(bal, ['Stocks'])} action={<button type="button" className="iv-link" onClick={() => go({ v: 'fundamentals' })}>Fundamentals <ArrowRight size={15} /></button>}>
              <BalanceRows rows={bal.rows.filter((r) => r.group === 'Stocks').slice(0, 4)} />
            </Card>
          </Block>
        )}
        {data.storage && <Block id="storage" title="US gas storage" span={6}><GasStorage st={data.storage} /></Block>}
        {pins.map(([key, c]) => <Block key={key} id={`pin:${key}`} title={c.title} span={c.span}>{c.node}</Block>)}
      </Board>
    </div>
  )
}

// —— Cards from other views that can be pinned to the Overview ——
const FUND = { stocks: 'US oil stocks', trade: 'US crude and product trade', supply: 'US supply' }
function pinCard(key, { data, go, livePoly }) {
  const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
  if (kind === 'series') {
    const meta = byId[id]
    return data.series[id]?.data?.length ? { title: meta?.name || id, span: 4, node: <MiniSeries data={data} id={id} title={meta?.name || id} go={go} /> } : null
  }
  if (kind === 'fund') {
    if (id === 'pipelines') return { title: 'Canadian pipeline map', span: 12, node: <Suspense fallback={<p className="iv-empty">Loading the map…</p>}><Pipelines data={data} Card={Card} go={go} /></Suspense> }
    if (id === 'storage') return data.storage ? { title: 'US gas storage', span: 4, node: <GasStorage st={data.storage} /> } : null
    return data.balance && FUND[id] ? { title: FUND[id], span: 6, node: <BalanceCard b={data.balance} g={id[0].toUpperCase() + id.slice(1)} /> } : null
  }
  if (kind === 'odds') {
    const m = (data.predictions?.markets || []).find((x) => x.id === id)
    return m ? { title: m.title, span: 4, node: <OddsCard m={m} live={livePoly.get(m.id)} asOf={data.predictions?.updated} /> } : null
  }
  return null
}

const NEWS_AGO = (iso) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 6e4)); return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d` }
// Headlines come from the data job, so new ones arrive when it runs (about every 15 minutes
// in market hours). The page rechecks the file every 10 seconds; Refresh checks at once.
// `about` narrows the list to headlines that mention the selected instrument, when any do.
const NEWS_KEYS = [
  [/^(wti|brent|wcs|syn|msw|cdn|dubai|crude|oil)/, /\b(crude|oil|opec|barrel|wti|brent|wcs|refiner|pipeline|sands)\b/i],
  [/^(ng|hh|aeco|gas|dawn|station|ttf|jkm|lng)/, /\b(gas|lng|aeco|henry hub|storage|montney)\b/i],
  [/^(rbob|ho|gasoline|diesel|crack|ulsd)/, /\b(gasoline|diesel|refin|crack|fuel|distillate)\b/i],
]
function NewsCard({ news, about }) {
  const [src, setSrc] = useState('all')
  const [busy, setBusy] = useState(false)
  const [, setBeat] = useState(0)
  useEffect(() => { const i = setInterval(() => setBeat((n) => n + 1), 30000); return () => clearInterval(i) }, [])
  const refresh = () => { setBusy(true); window.dispatchEvent(new Event('pi-refresh')); setTimeout(() => setBusy(false), 900) }
  const sources = [...new Set(news.items.map((n) => n.source))]
  const name = about ? (about.code || about.name || '').split(/[ ,(]/)[0] : ''
  const rx = about && (NEWS_KEYS.find(([k]) => k.test(about.id))?.[1])
  const nameRx = name.length > 2 ? new RegExp(`\\b${name.replace(/[^\w]/g, '')}`, 'i') : null
  const own = about ? news.items.filter((n) => (nameRx && nameRx.test(n.title)) || (rx && rx.test(n.title))) : []
  const [mine, setMine] = useState(true)
  const base = about && mine && own.length >= 3 ? own : news.items
  const list = base.filter((n) => src === 'all' || n.source === src)
  return (
    <Card title="Energy news" sub={`${sources.length} ${sources.length === 1 ? 'source' : 'sources'} · updated ${NEWS_AGO(news.updated)} ago · links open the publisher`} className="iv-news" noExport
      action={<button type="button" className={`iv-news-ref${busy ? ' busy' : ''}`} onClick={refresh} title="Check for new headlines now"><RotateCcw size={14} /> Refresh</button>}>
      <div className="iv-news-src">
        {about && own.length >= 3 && <button type="button" className={mine ? 'on' : ''} aria-pressed={mine} onClick={() => setMine(!mine)}>Related to {about.code}</button>}
        {sources.length > 1 && [['all', 'All'], ...sources.map((x) => [x, x])].map(([k, l]) => <button key={k} type="button" className={src === k ? 'on' : ''} aria-pressed={src === k} onClick={() => setSrc(k)}>{l}</button>)}
      </div>
      <ul className="iv-news-list">
        {list.length === 0 && <li className="iv-empty">No headlines from this source right now.</li>}
        {list.map((n) => (
          <li key={n.url}>
            <a href={n.url} target="_blank" rel="noopener noreferrer">
              <b>{n.title}</b>
              <span><em>{n.source}</em>{n.time && <time dateTime={n.time}>{NEWS_AGO(n.time)} ago</time>}</span>
            </a>
          </li>
        ))}
      </ul>
    </Card>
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
          <Chg v={r.chg} unit={r.unit === 'MMbbl' ? 'x' : 'kb/d'} neutral />
        </li>
      ))}
    </ul>
  )
}

function GasStorage({ st }) {
  return (
    <Card title={<>US gas storage <Stale s={st} /></>} sub={`EIA weekly · week to ${dfmt(st.week)} · next report Thu 10:30 am ET`} exp={() => storageSpec(st)}>
      <div className="iv-big"><span className="iv-big-v">{fmt(st.stocks, 'Bcf')}</span><small className="iv-unit">Bcf</small><Chg v={st.net_change} unit="Bcf" vs="w/w" neutral /></div>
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
    <Card title="Consumer sentiment" sub="University of Michigan · monthly" exp={() => seriesSpec(s, 'Consumer sentiment')} action={<button type="button" className="iv-link" onClick={() => go({ v: 'macro' })}>Macro <ArrowRight size={15} /></button>}>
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
      <Card title="Markets" sub="Select to chart" className="iv-list-card" exp={() => instrumentsSpec(INSTRUMENTS.flatMap((g) => g.rows.filter((r) => data.series[r.id]?.data?.length).map((r) => {
        const x = data.series[r.id], qx = quote(x)
        return [g.group, r.code, r.tick || '', r.name, qx?.last[1] ?? null, x.unit === 'index' ? '' : x.unit, qx?.chg ?? null, qx?.chgPct == null ? null : qx.chgPct / 100, qx?.last[0] ?? null, x.freq, x.source?.name || '']
      })))}>
        {INSTRUMENTS.filter((g) => g.rows.some((r) => data.series[r.id])).map((g) => (
          <div key={g.group} className="iv-grp">
            <h3>{g.group}</h3>
            {g.rows.filter((r) => data.series[r.id]).map((r) => {
              const qs = quote(data.series[r.id])
              return (
                <button key={r.id} type="button" className={`iv-li${sel.id === r.id ? ' on' : ''}`} onClick={() => go({ s: r.id })}>
                  <span className="iv-li-n"><b>{r.code}{r.tick && <small className="iv-tick">{r.tick}</small>}{data.series[r.id].stale && <i className="iv-stale-dot" title={data.series[r.id].staleReason || 'Stale'} />}</b>{r.note && <em>{r.note}</em>}</span>
                  <span className="iv-li-v">{qs ? fmt(qs.last[1], data.series[r.id].unit) : '—'}</span>
                  <span className={`iv-li-c ${sign(qs?.chg)}`}>{qs ? (isNoPct(r.id) ? pm(qs.chg, data.series[r.id].unit) : pct(qs.chgPct)) : ''}</span>
                </button>
              )
            })}
          </div>
        ))}
      </Card>

      <Board view="markets">
        <Block id="chart" title="Chart" span={12} pin={q ? `series:${sel.id}` : undefined}>
        <Card className="iv-chart-card">
          {!q ? <p className="iv-empty">No data for {sel.name} at the last update.</p> : (
            <>
              <div className="iv-qhead">
                <div>
                  <span className="iv-tag">{sel.group}</span>
                  <h2 className="iv-qname">{sel.name}</h2>
                  <p className="iv-qsub">{s.label && s.label !== sel.name ? `${s.label} · ` : ''}{unitLabel(s.unit) || 'index'} · {s.freq}<Stale s={s} /></p>
                  <DeskLinks list={deskFor({ view: 'markets', series: sel.id }).slice(0, 2)} />
                </div>
                <div className="iv-qlast">
                  <span className="iv-big-v">{fmt(q.last[1], s.unit)}</span>
                  <Chg v={q.chg} unit={s.unit} p={q.chgPct} vs={q.vs} />
                  <em>{monthly ? 'Month of ' : 'As of '}{dfmt(q.last[0], s.freq)}</em>
                  {s.liveAt && (s.liveHL
                    ? <em className="iv-qlive" title={`Yahoo ${s.liveHL.base} at ${settleAt(s.liveHL.baseTime)}, moved by Hyperliquid ${s.liveHL.coin} since then`}><i />Live · every 3 s · Yahoo + Hyperliquid move</em>
                    : <em className="iv-qlive" title={`Live price from ${s.source?.name}`}><i />Live · last trade {ago(s.liveAt)}</em>)}
                  {(() => {
                    const lv = data.live?.[LIVE_TAG[sel.id]]
                    if (!fresh(lv)) return null
                    return <em className="iv-qlive" title={`${lv.name} (${lv.symbol}), last trade ${settleAt(lv.time)}`}><i />Live {lv.code} {/=F$/.test(lv.symbol || '') ? 'futures' : /=X$/.test(lv.symbol || '') ? 'spot' : 'quote'} {fmt(lv.price, lv.unit)} · {ago(lv.time)}</em>
                  })()}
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
                <ExportMenu what={sel.name} formats={['xlsx', 'snap', 'png', 'pdf', 'csv']} hints={{ snap: 'PNG of this card, as shown' }}
                  make={() => ({ ...seriesExport({ s, meta: sel, stats, q }), node: () => document.querySelector('.iv-row-mk .iv-chart-card') })} />
              </div>
              <TermChart lines={[{ key: s.id, name: sel.name, data: cut(s.data, months, monthly) }]} unit={s.unit} monthly={monthly} up={(q.chg ?? 0) >= 0} height={360} />
            </>
          )}
        </Card>
        </Block>

        <Block id="compare" title="Compare" span={12}><Compare data={data} sel={sel} /></Block>

        {data.news?.items?.length > 0 && <Block id="news" title="Energy news" span={12}><NewsCard news={data.news} about={sel} /></Block>}

        {q && <Block id="insights" title="Insights" span={12}><Insights s={s} id={sel.id} live={data.implied} markets={data.predictions?.markets} onTech={() => go({ v: 'technicals', s: sel.id })} /></Block>}

        {q && (
          <Block id="recent" title="Recent values" span={6}>
            <Card title="Recent values" exp={() => seriesSpec(s, sel.name)}>
              <ul className="iv-hist">
                {s.data.slice(-8).reverse().map((p, i, arr) => {
                  const c = arr[i + 1] ? p[1] - arr[i + 1][1] : null
                  return <li key={p[0]}><span>{dfmt(p[0], s.freq)}</span><b>{fmt(p[1], s.unit)}</b><span className={`iv-li-c ${sign(c)}`}>{pm(c, s.unit)}</span></li>
                })}
              </ul>
            </Card>
          </Block>
        )}
        {q && (
          <Block id="source" title="Source" span={6}>
            <Card title="Source">
              <p className="iv-src"><a href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.name} <ArrowUpRight size={14} /></a></p>
              {s.derived && <p className="iv-src-note">{s.derived}</p>}
              {s.note && <p className="iv-src-note">{s.note}.</p>}
              <p className="iv-src-note">Last observation {dfmt(q.last[0], s.freq)}{s.updated ? `; checked ${ago(s.updated)}` : ''}. The value is {s.freq === 'daily' ? 'an end-of-day price' : s.freq === 'weekly' ? 'a weekly reading' : 'a monthly average or reading'}.{s.lag ? ` ${s.lag}.` : ''}</p>
              {s.stale && <p className="iv-src-note iv-warn">{s.staleReason || 'Not updated by the last data run'}.</p>}
            </Card>
          </Block>
        )}
      </Board>
    </div>
  )
}

// Compare two instruments on one chart. Same unit: prices on one axis, or the
// spread between them. Different units: both indexed to 100 at the start of
// the range, so there is never a second axis.
const PAIR = { wti_f1: 'brent_f1', brent_f1: 'wti_f1', ng_f1: 'ttf_f1', ttf_f1: 'ng_f1', rb_f1: 'wti_f1', ho_f1: 'brent_f1', wti: 'brent', brent: 'wti', henry_hub: 'ng_f1', ust_2y: 'ust_10y', ust_10y: 'ust_2y', gold_f1: 'dxy', dxy: 'gold_f1', cad_usd: 'wti_f1', eur_usd: 'dxy' }
const CMP_RANGES = [['1M', 1], ['3M', 3], ['6M', 6], ['1Y', 12], ['2Y', 24]]
// policy rates move in steps (almost always zero), so no daily comparison means anything
const cmpOk = (s) => s && s.freq === 'daily' && !s.policy && s.data?.length > 20
const TENOR = { ust_2y: 2, ust_10y: 10 }
const CMP_HINT = (a, b) => {
  const ids = [a, b]
  if (ids.includes('cad_usd')) return 'USD/CAD is C$ per US$: a falling line is a stronger Canadian dollar. Oil up usually means this line down.'
  if (ids.includes('eur_usd') && ids.includes('dxy')) return 'Euro in US$ up means the dollar index down, so expect a negative correlation.'
  return null
}
function Compare({ data, sel }) {
  const opts = useMemo(() => ALL.filter((r) => cmpOk(data.series[r.id])), [data])
  const label = (id) => byId[id]?.code || id
  const idOf = Object.fromEntries(opts.map((r) => [r.code, r.id]))
  const defaults = useCallback(() => {
    const a = cmpOk(data.series[sel.id]) ? sel.id : 'wti_f1'
    const b = PAIR[a] && cmpOk(data.series[PAIR[a]]) ? PAIR[a] : a === 'wti_f1' ? 'brent_f1' : 'wti_f1'
    // yield curves read long minus short, as the 2s10s does
    return TENOR[a] && TENOR[b] && TENOR[a] < TENOR[b] ? [b, a] : [a, b]
  }, [data, sel.id])
  const [[a, b], setPairRaw] = useState(defaults)
  const [range, setRange] = useState('1M')
  const [mode, setMode] = useState('price')
  // The pair follows the instrument picked in the list until the user chooses their own.
  // It must not depend on the data object, which is replaced on every live tick.
  const picked = useRef(false)
  const setPair = (v) => { picked.current = true; setPairRaw(v) }
  const reset = () => { picked.current = false; setPairRaw(defaults()); setRange('1M'); setMode('price') }
  const defRef = useRef(defaults); defRef.current = defaults
  useEffect(() => { if (!picked.current) setPairRaw(defRef.current()) }, [sel.id])

  const sa = data.series[a], sb = data.series[b]
  const same = sa && sb && sa.unit === sb.unit && sa.unit !== 'index'
  const months = CMP_RANGES.find((r) => r[0] === range)[1]
  const g = useMemo(() => {
    if (!sa || !sb) return null
    const from = back([sa.data.at(-1)[0], sb.data.at(-1)[0]].sort().pop(), months)
    const mb = new Map(sb.data.map((p) => [p[0], p[1]]))
    const rows = sa.data.filter(([d]) => d >= from && mb.has(d)).map(([d, v]) => [d, v, mb.get(d)])
    if (rows.length < 3) return null
    // Correlation of daily changes over the last 90 shared days, whatever range is on screen:
    // a month of data (about 20 points) is too few to say anything.
    const all = sa.data.filter(([d]) => mb.has(d)).map(([d, v]) => [d, v, mb.get(d)]).slice(-91)
    const ra = [], rb = []
    for (let i = 1; i < all.length; i++) {
      const [, a0, b0] = all[i - 1], [, a1, b1] = all[i]
      // levels that can be near zero (spreads, yields) use changes, prices use % changes
      ra.push(NO_PCT.has(a) || !a0 ? a1 - a0 : a1 / a0 - 1); rb.push(NO_PCT.has(b) || !b0 ? b1 - b0 : b1 / b0 - 1)
    }
    const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length
    const ma = mean(ra), mbm = mean(rb)
    let sab = 0, saa = 0, sbb = 0
    ra.forEach((v, i) => { sab += (v - ma) * (rb[i] - mbm); saa += (v - ma) ** 2; sbb += (rb[i] - mbm) ** 2 })
    const nObs = ra.length
    const corr = nObs >= 30 && saa && sbb ? sab / Math.sqrt(saa * sbb) : null
    const f = rows[0], l = rows.at(-1)
    const perf = (v0, v1, id) => (NO_PCT.has(id) || !v0 ? null : (v1 / v0 - 1) * 100)
    return { rows, corr, nObs, idxOk: f[1] > 0 && f[2] > 0, f, l, pa: perf(f[1], l[1], a), pb: perf(f[2], l[2], b) }
  }, [sa, sb, a, b, months])

  // indexing divides by the first value: it needs both above zero (a spread of -15 widening to -20 would plot as up)
  const idxOk = !g || g.idxOk
  const m = same ? (mode === 'index' && !idxOk ? 'price' : mode) : 'index'
  const na = label(a), nb = label(b)
  let lines = [], unit = sa?.unit
  if (g) {
    if (m === 'spread') { lines = [{ key: 's', name: `${na} minus ${nb}`, data: g.rows.map(([d, x, y]) => [d, Math.round((x - y) * 1e4) / 1e4]) }] }
    else if (m === 'index') { unit = 'index'; lines = [{ key: 'a', name: na, data: g.rows.map(([d, x]) => [d, (x / g.f[1]) * 100]) }, { key: 'b', name: nb, cls: 'tc-b', data: g.rows.map(([d, , y]) => [d, (y / g.f[2]) * 100]) }] }
    else lines = [{ key: 'a', name: na, data: g.rows.map(([d, x]) => [d, x]) }, { key: 'b', name: nb, cls: 'tc-b', data: g.rows.map(([d, , y]) => [d, y]) }]
  }
  const spread = g && same ? g.l[1] - g.l[2] : null
  const spread0 = g && same ? g.f[1] - g.f[2] : null
  const modes = same ? [['price', 'Prices'], ['spread', 'Spread'], ...(idxOk ? [['index', 'Indexed']] : [])] : [['index', 'Indexed to 100']]
  const hint = CMP_HINT(a, b)
  const lastUp = lines.length && lines[0].data.at(-1)[1] >= lines[0].data[0][1]

  return (
    <Card title="Compare" sub={same ? `Two instruments, ${unitLabel(sa.unit) || 'index'}` : 'Different units: both start at 100'} className="iv-cmp"
      exp={g && (same || idxOk) ? () => compareSpec({ na, nb, rows: g.rows, unit: sa.unit, same, corr: g.corr, nObs: g.nObs }) : undefined}
      action={<button type="button" className="iv-cmp-reset" onClick={reset}>Reset chart</button>}>
      <div className="iv-cmp-pick">
        <label><span><i className="iv-cmp-a" />First</span><Select value={label(a)} options={opts.map((r) => r.code)} onChange={(c) => setPair([idOf[c], b])} /></label>
        <label><span><i className="iv-cmp-b" />Second</span><Select value={label(b)} options={opts.map((r) => r.code)} onChange={(c) => setPair([a, idOf[c]])} /></label>
      </div>
      {!g ? <p className="iv-empty">These two have too few dates in common in this range.</p> : !same && !idxOk ? <p className="iv-empty">Different units need indexing to 100, which needs positive values on both. Pick a price series, or two with the same unit.</p> : (
        <>
          <div className="iv-bubbles">
            {same && <span className="iv-bubble"><em>Spread now</em><b>{pm(spread, sa.unit)}</b></span>}
            {same && <span className="iv-bubble"><em>Spread change, {range}</em><b className={sign(spread - spread0)}>{pm(spread - spread0, sa.unit)}</b></span>}
            {g.pa != null && <span className="iv-bubble"><em>{na}, {range}</em><b className={sign(g.pa)}>{pct(g.pa, 1)}</b></span>}
            {g.pb != null && <span className="iv-bubble"><em>{nb}, {range}</em><b className={sign(g.pb)}>{pct(g.pb, 1)}</b></span>}
            <span className="iv-bubble" title={`Correlation of daily changes over the last ${g.nObs} shared days, whatever range is shown. +1 move together, 0 unrelated, −1 opposite. About ±${(2 / Math.sqrt(Math.max(1, g.nObs))).toFixed(2)} is noise at this sample size. Closing times differ between markets, which pulls it toward zero.`}><em>Correlation, 90 days</em><b>{g.corr == null ? '—' : <>{(Math.abs(g.corr) < 0.005 ? 0 : g.corr).toFixed(2)}<small> ±{(2 / Math.sqrt(g.nObs)).toFixed(2)} · n {g.nObs}</small></>}</b></span>
          </div>
          <div className="iv-chart-bar">
            <Seg value={range} onChange={setRange} items={CMP_RANGES.map(([r]) => [r, r])} />
            {modes.length > 1 ? <Seg value={m} onChange={setMode} items={modes} /> : <span className="iv-cmp-note">Indexed to 100 on {dfmt(g.f[0], 'daily')}</span>}
          </div>
          <TermChart lines={lines} unit={unit} up={m === 'spread' ? spread >= 0 : lastUp} area={false} height={300} />
          {hint && <p className="iv-cmp-note">{hint}</p>}
        </>
      )}
    </Card>
  )
}

// Three insights on the selected series, plus the market view when one is linked.
function Insights({ s, id, markets, live, compact, onTech }) {
  const list = useMemo(() => insights(s, id), [s, id])
  const mv = useMemo(() => marketView(id, markets, live), [id, markets, live])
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
    <Card title="Insights" sub="Computed from this series' own history. Not investment advice." exp={() => insightsSpec(list, byId[id]?.name || id)}
      action={onTech && <button type="button" className="iv-link" onClick={onTech}>Technical analysis <ArrowRight size={15} /></button>}>
      {body}
    </Card>
  )
}

// —— Balances ——
function BalanceCard({ b, g }) {
  const sub = { Stocks: 'Inventories, end of week', Trade: 'Imports and exports, weekly average', Supply: 'Production and refinery runs' }[g]
  return (
    <Card title={<>{FUND[g.toLowerCase()]} <Stale s={b} /></>} sub={`${sub} · week to ${dfmt(b.week)} · EIA weekly, next report Wed 10:30 am ET`} exp={() => balanceSpec(b, [g])}>
      <table className="iv-tbl">
        <thead><tr><th>Series</th><th>Latest</th><th>w/w</th><th>Year ago</th></tr></thead>
        <tbody>
          {b.rows.filter((r) => r.group === g).map((r) => {
            const u = r.unit === 'MMbbl' ? 'x' : 'kb/d'
            return (
              <tr key={r.label}>
                <td>{r.label}<em>{r.unit}</em></td>
                <td>{fmt(r.cur, u)}</td>
                <td><span className="iv-pill fl">{pm(r.chg, u)}</span></td>
                <td className="mut">{fmt(r.yearAgo, u)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

// Balances and the pipeline map in one view: stocks, trade, supply, storage, egress.
function Fundamentals({ data, go }) {
  const b = data.balance
  return (
    <Board view="fundamentals">
      <Block id="pipelines" title="Canadian pipeline map" span={12} pin="fund:pipelines">
        <Suspense fallback={<p className="iv-empty">Loading the map…</p>}><Pipelines data={data} Card={Card} go={go} /></Suspense>
      </Block>
      {b && <Block id="stocks" title={FUND.stocks} span={4}><BalanceCard b={b} g="Stocks" /></Block>}
      {b && <Block id="trade" title={FUND.trade} span={4} pin="fund:trade"><BalanceCard b={b} g="Trade" /></Block>}
      {b && <Block id="supply" title={FUND.supply} span={4} pin="fund:supply"><BalanceCard b={b} g="Supply" /></Block>}
      <Block id="egress" title="Egress" span={12}>
        <Card title="How full are the lines out of Western Canada?" sub="Monthly throughput, Mainline apportionment, crude by rail and the daily WCS differential" noExport
          action={<button type="button" className="iv-link" onClick={() => go({ v: 'egress' })}>Open Egress <ArrowRight size={14} /></button>} />
      </Block>
      {data.storage && <Block id="storage" title="US gas storage" span={4}><GasStorage st={data.storage} /></Block>}
      {b && (
        <Block id="source" title="Source" span={8}>
          <Card title="Source" sub="Weekly" noExport>
            <p className="iv-src"><a href={b.source.url} target="_blank" rel="noopener noreferrer">{b.source.name} <ArrowUpRight size={14} /></a></p>
            {data.storage && <p className="iv-src"><a href={data.storage.source.url} target="_blank" rel="noopener noreferrer">{data.storage.source.name} <ArrowUpRight size={14} /></a></p>}
            <p className="iv-src-note">The EIA publishes oil data on Wednesdays and gas storage on Thursdays. Stocks in millions of barrels; flows in thousands of barrels a day.</p>
          </Card>
        </Block>
      )}
    </Board>
  )
}

// —— Macro ——
const MACRO = [
  ['umcsent', 'Consumer sentiment'], ['mich_infl', 'Inflation expectations, 1 year'], ['us_gasoline', 'US retail gasoline'],
  ['fed_funds', 'Effective fed funds'], ['ust_2y', 'US 2-year yield'], ['ust_10y', 'US 10-year yield'],
  ['curve_2s10s', 'US 10Y minus 2Y'], ['can_10y', 'Canada 10-year yield'], ['cad_usd', 'USD/CAD'],
  ['eur_usd', 'EUR/USD'], ['usd_broad', 'Broad US dollar index'],
]
function MiniSeries({ data, id, title, go }) {
  const s = data.series[id], q = quote(s)
  if (!q) return null
  const monthly = s.freq === 'monthly'
  return (
    <Card title={<>{title} <Stale s={s} /></>} sub={`${s.freq} · as of ${dfmt(q.last[0], s.freq)}`} className="iv-mini" exp={() => seriesSpec(s, title)}
      action={<button type="button" className="iv-icon-btn" onClick={() => go({ v: 'markets', s: id })} aria-label={`Open ${title} in Markets`}><ArrowUpRight size={16} /></button>}>
      <div className="iv-big"><span className="iv-big-v">{fmt(q.last[1], s.unit)}</span><small className="iv-unit">{unitLabel(s.unit)}</small><Chg v={q.chg} unit={s.unit} vs={q.vs} /></div>
      <TermChart lines={[{ key: id, name: title, data: cut(s.data, monthly ? 36 : 12, monthly) }]} unit={s.unit} monthly={monthly} up={(q.chg ?? 0) >= 0} height={150} />
    </Card>
  )
}
function Macro({ data, go }) {
  return (
    <Board view="macro">
      {MACRO.filter(([id]) => quote(data.series[id])).map(([id, title]) => (
        <Block key={id} id={id} title={title} span={4} pin={id === 'umcsent' ? undefined : `series:${id}`}><MiniSeries data={data} id={id} title={title} go={go} /></Block>
      ))}
    </Board>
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
          <Board view={`odds-${g.toLowerCase()}`}>
            {list.map((m) => <Block key={m.id} id={m.id} title={m.title} span={4} pin={`odds:${m.id}`}><OddsCard m={m} live={livePoly.get(m.id)} asOf={data.predictions?.updated} /></Block>)}
          </Board>
        </div>
      ))}
    </div>
  )
}

function OddsCard({ m, live, asOf }) {
  const box = useRef(null)
  const rows = live || m.rows
  const closes = m.closes && new Date(m.closes).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })
  return (
    <section className="au-card iv-card iv-odds" ref={box}>
      <header className="iv-odds-h">
        <span className={`iv-venue ${m.venue.toLowerCase()}`}>{m.venue}</span>
        {live && <span className="iv-live-dot" title="Refreshing live">Live</span>}
        <a href={m.url} target="_blank" rel="noopener noreferrer" className="iv-icon-btn iv-odds-open" aria-label={`Open on ${m.venue}`}><ArrowUpRight size={16} /></a>
        <CardExport box={box} name={m.title} make={() => oddsSpec([m], () => live)} />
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
        {!live && asOf && <span>Odds {ago(asOf)}</span>}
      </footer>
    </section>
  )
}
