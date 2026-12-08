import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import LineChart, { fmtNum, fmtDate } from '../components/dash/LineChart.jsx'

// Market monitor: free public data that marketers, analysts and executives check
// every day. Data comes from public/data/dashboard.json, built by `npm run data`
// (scripts/data/fetch.mjs) before each deploy.

const RANGES = [
  { key: '6m', label: '6M', months: 6 },
  { key: '1y', label: '1Y', months: 12 },
  { key: '2y', label: '2Y', months: 24 },
]

const SECTIONS = [
  {
    title: 'Crude and products',
    cards: [
      { id: 'wti', title: 'WTI crude', note: 'Cushing spot' },
      { id: 'brent_wti', title: 'Brent minus WTI', note: 'The export arbitrage for US crude', zero: true },
      { id: 'crack_321', title: '3-2-1 crack spread', note: 'New York Harbor spot products against WTI' },
      { id: 'wcs', title: 'WCS, Hardisty', note: 'Monthly average' },
      { id: 'wcs_wti', title: 'WCS minus WTI', note: 'The heavy differential, monthly', zero: true },
    ],
  },
  {
    title: 'Natural gas',
    cards: [
      { id: 'henry_hub', title: 'Henry Hub', note: 'Louisiana spot' },
      { id: 'ab_gas', title: 'Alberta gas price', note: 'Monthly average, in C$ per GJ' },
      { storage: true, title: 'US gas storage', note: 'Lower 48, weekly' },
    ],
  },
  {
    title: 'Canadian crude egress',
    lede: 'Throughput against available capacity. When a line runs full, barrels back up in Alberta and the WCS discount widens.',
    cards: [
      { pipe: 'tmx', title: 'Trans Mountain', note: 'To Burnaby and the Pacific' },
      { pipe: 'mainline', title: 'Enbridge Mainline', note: 'Export at Gretna, to the US Midwest' },
      { pipe: 'keystone', title: 'Keystone', note: 'Export at Haskett, to the US' },
    ],
  },
  {
    title: 'Power and currency',
    cards: [
      { id: 'aeso_pool', title: 'Alberta pool price', note: 'Daily average of hourly prices' },
      { id: 'cad_usd', title: 'Canadian dollar', note: 'C$ per US$' },
    ],
  },
]

const cut = (data, months, monthly) => {
  if (!data?.length) return []
  const m = monthly ? Math.max(months, 12) : months
  const end = new Date(data[data.length - 1][0] + 'T00:00:00')
  end.setMonth(end.getMonth() - m)
  const from = end.toISOString().slice(0, 10)
  return data.filter(([d]) => d >= from)
}

function Change({ data, unit, monthly }) {
  if (!data || data.length < 2) return null
  const [, a] = data[data.length - 2]
  const [, b] = data[data.length - 1]
  const diff = b - a
  const dir = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
  return (
    <span className={`dash-change dash-change-${dir}`}>
      {diff > 0 ? '▲' : diff < 0 ? '▼' : '■'} {diff > 0 ? '+' : ''}{fmtNum(diff, unit)}
      <span className="dash-change-vs"> vs prior {monthly ? 'month' : 'day'}</span>
    </span>
  )
}

function Foot({ s, extraCsv = [] }) {
  return (
    <footer className="dash-foot">
      <span>
        Source: <a href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.name}</a>
        {s.derived && <span className="dash-derived">. {s.derived}</span>}
      </span>
      <span className="dash-csvs">
        {[s, ...extraCsv].map((x) => (
          <a key={x.id} href={`/data/${x.id}.csv`} download className="dash-csv">
            <Download size={13} aria-hidden="true" /> {extraCsv.length ? x.label.replace(/^.*? (throughput|available capacity)$/, '$1') : 'CSV'}
          </a>
        ))}
      </span>
    </footer>
  )
}

function SeriesCard({ card, s, months }) {
  if (!s) {
    return (
      <article className="au-card dash-card dash-card-missing">
        <header className="dash-head"><h3>{card.title}</h3><span className="dash-note">{card.note}</span></header>
        <p className="dash-empty">The source did not answer at the last update. It will appear when it does.</p>
      </article>
    )
  }
  const monthly = s.freq === 'monthly'
  const last = s.data[s.data.length - 1]
  return (
    <article className="au-card dash-card">
      <header className="dash-head">
        <h3>{card.title}</h3>
        <span className="dash-note">{card.note}</span>
      </header>
      <div className="dash-figure">
        <span className="dash-value">{fmtNum(last[1], s.unit)}</span>
        <span className="dash-unit">{s.unit}</span>
      </div>
      <div className="dash-meta">
        <Change data={s.data} unit={s.unit} monthly={monthly} />
        <span className="dash-asof">{fmtDate(last[0], monthly)}{s.stale ? ' · not updated' : ''}</span>
      </div>
      <LineChart
        lines={[{ key: s.id, data: cut(s.data, months, monthly) }]}
        unit={s.unit}
        monthly={monthly}
        zero={card.zero}
        label={`${card.title}, ${s.unit}, ${s.freq}. Latest ${fmtNum(last[1], s.unit)} on ${last[0]}.`}
      />
      <Foot s={s} />
    </article>
  )
}

function PipeCard({ card, flow, cap, months }) {
  if (!flow || !cap) return <SeriesCard card={card} s={null} />
  const lf = flow.data[flow.data.length - 1]
  const capAt = cap.data.find(([d]) => d === lf[0])?.[1] ?? cap.data[cap.data.length - 1][1]
  const util = (lf[1] / capAt) * 100
  return (
    <article className="au-card dash-card">
      <header className="dash-head"><h3>{card.title}</h3><span className="dash-note">{card.note}</span></header>
      <div className="dash-figure">
        <span className="dash-value">{util.toFixed(0)}%</span>
        <span className="dash-unit">full</span>
      </div>
      <div className="dash-meta">
        <span className="dash-change">{fmtNum(lf[1], 'kb/d')} of {fmtNum(capAt, 'kb/d')} kb/d</span>
        <span className="dash-asof">{fmtDate(lf[0], true)}{flow.stale ? ' · not updated' : ''}</span>
      </div>
      <LineChart
        lines={[
          { key: 'cap', short: 'Capacity', data: cut(cap.data, months, true), muted: true },
          { key: 'flow', short: 'Flow', data: cut(flow.data, months, true) },
        ]}
        unit="kb/d"
        monthly
        label={`${card.title}: throughput ${lf[1]} kb/d against capacity ${capAt} kb/d in ${lf[0]}.`}
      />
      <Foot s={flow} extraCsv={[cap]} />
    </article>
  )
}

function StorageCard({ card, st }) {
  if (!st) return <SeriesCard card={card} s={null} />
  const vs5 = st.vs_five_year_pct
  return (
    <article className="au-card dash-card">
      <header className="dash-head"><h3>{card.title}</h3><span className="dash-note">{card.note}</span></header>
      <div className="dash-figure">
        <span className="dash-value">{fmtNum(st.stocks, 'kb/d')}</span>
        <span className="dash-unit">Bcf</span>
      </div>
      <div className="dash-meta">
        <span className={`dash-change dash-change-${st.net_change > 0 ? 'up' : 'down'}`}>
          {st.net_change > 0 ? '▲ +' : '▼ '}{st.net_change} Bcf<span className="dash-change-vs"> this week</span>
        </span>
        <span className="dash-asof">Week to {fmtDate(st.week)}{st.stale ? ' · not updated' : ''}</span>
      </div>
      <dl className="dash-stats">
        <div><dt>Five-year average</dt><dd>{fmtNum(st.five_year_avg, 'kb/d')} Bcf</dd></div>
        <div><dt>Against five-year average</dt><dd>{vs5 > 0 ? '+' : ''}{vs5}%</dd></div>
        <div><dt>Year ago</dt><dd>{fmtNum(st.year_ago, 'kb/d')} Bcf</dd></div>
        <div><dt>Against year ago</dt><dd>{st.vs_year_ago_pct > 0 ? '+' : ''}{st.vs_year_ago_pct}%</dd></div>
      </dl>
      <footer className="dash-foot">
        <span>Source: <a href={st.source.url} target="_blank" rel="noopener noreferrer">{st.source.name}</a></span>
      </footer>
    </article>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [range, setRange] = useState('1y')
  const months = RANGES.find((r) => r.key === range).months

  useEffect(() => {
    fetch('/data/dashboard.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setFailed(true))
  }, [])

  const updated = useMemo(() => data && new Date(data.generated).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Edmonton', timeZoneName: 'short',
  }), [data])

  return (
    <section className="dk-page dash-page">
      <header className="dk-page-head">
        <span className="au-badge">Market monitor</span>
        <h1>The numbers we watch</h1>
        <p>
          Prices, spreads, storage and pipeline flows for oil, gas and power, from free public
          sources. Every figure shows its source and date, and every series downloads as CSV.
        </p>
      </header>

      <div className="dash-bar">
        <div className="pillar-tabs" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r.key} type="button" className={range === r.key ? 'on' : ''} onClick={() => setRange(r.key)}>{r.label}</button>
          ))}
        </div>
        {updated && <span className="dash-updated">Updated {updated}</span>}
      </div>

      {failed && <p className="dk-empty">The data could not load. Please refresh the page.</p>}
      {!data && !failed && <p className="dk-empty">Loading the data…</p>}

      {data && SECTIONS.map((sec) => (
        <section key={sec.title} className="dash-sec">
          <h2>{sec.title}</h2>
          {sec.lede && <p className="dash-lede">{sec.lede}</p>}
          <div className="dash-grid">
            {sec.cards.map((card) =>
              card.storage ? <StorageCard key="st" card={card} st={data.storage} />
                : card.pipe ? <PipeCard key={card.pipe} card={card} flow={data.series[`${card.pipe}_flow`]} cap={data.series[`${card.pipe}_cap`]} months={months} />
                  : <SeriesCard key={card.id} card={card} s={data.series[card.id]} months={months} />
            )}
          </div>
        </section>
      ))}

      <p className="disclaimer dash-disclaimer">
        For information only. Not investment advice. Daily prices are end-of-day spot prices from
        public sources and lag the market by one or more days. Monthly series are averages. We do
        not show exchange settlement prices (for example NGX AECO or ICE), which need a licence.
      </p>
    </section>
  )
}
