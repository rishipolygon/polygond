// Export specs for the cards on Intel (see exports.js for the spec format).
// Each builder takes plain data and returns { title, sub, stats, chart, sheets }.
// The card title and picture are added by exportKit.jsx.
import { fmt } from './TermChart.jsx'
import { numFmt, signTone } from './exports.js'
import { keyName, contractCode } from './cme.js'

const ymIso = (k) => (k == null ? null : `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, '0')}-01`)
const r4 = (v) => (v == null || !isFinite(v) ? null : Math.round(v * 1e4) / 1e4)
const ET = (iso) => (iso ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' }) : null)
const sgn = (v, u) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${fmt(v, u)}`)
const DATE = (h = 'Date') => ({ h, w: 13, date: true })
const NUM = (h, u, w = 13, extra = {}) => ({ h, w, num: numFmt(u), ...extra })
const CHG = (h, u, w = 12) => ({ h, w, num: numFmt(u), tone: signTone })
const BASIS = { live: 'Live (3-second feed)', quoted: 'Traded today', model: 'Prior settle + front-month move', interp: 'Interpolated' }
const ROOT = { wti: 'CL', brent: 'BZ', ng: 'NG' }

// One price series: headline numbers, a chart of the recent history and the full history
export function seriesSpec(s, name, { points = 260 } = {}) {
  if (!s?.data?.length) return null
  const u = s.unit, last = s.data.at(-1), prev = s.data.at(-2)
  const chg = prev ? last[1] - prev[1] : null
  return {
    slug: s.id || name, sub: `${u || 'index'} · ${s.freq}`, source: s.source, asOf: last[0], monthly: s.freq === 'monthly', stale: s.stale,
    stats: [['Last', `${fmt(last[1], u)} ${u && u !== 'index' ? u : ''}`.trim()], ['Change', sgn(chg, u), signTone(chg)], ['Observations', s.data.length.toLocaleString('en-US')]],
    chart: { unit: u, lines: [{ name, data: s.data.slice(-points) }] },
    sheets: [{
      name: 'Full history', title: `${name}, full history`,
      cols: [DATE(), NUM(`${name}${u && u !== 'index' ? ` (${u})` : ''}`, u, 28)],
      rows: s.data.map(([d, v]) => [d, v]),
      note: s.source ? `Source: ${s.source.name}, ${s.source.url}` : null,
    }],
  }
}

// Several series side by side on one date column (the KPI row, the macro grid)
export function seriesTableSpec(list, title) {
  const rows = list.filter((x) => x.s?.data?.length).map(({ name, s }) => {
    const last = s.data.at(-1), prev = s.data.at(-2), chg = prev ? last[1] - prev[1] : null
    return [name, last[1], s.unit === 'index' ? '' : s.unit, chg, prev && prev[1] ? (chg / Math.abs(prev[1])) : null, last[0], s.freq, s.source?.name || '']
  })
  return {
    slug: title, sub: 'Latest values',
    sheets: [{
      name: 'Latest', title,
      cols: [{ h: 'Series', w: 30 }, { h: 'Last', w: 12, num: '#,##0.00##' }, { h: 'Unit', w: 12 }, { h: 'Change', w: 11, num: '#,##0.00##', tone: signTone }, { h: 'Change %', w: 10, num: '0.00%', tone: signTone }, DATE('As of'), { h: 'Frequency', w: 10 }, { h: 'Source', w: 34 }],
      rows,
    }],
  }
}

// The live quotes strip
export function quotesSpec(list) {
  return {
    slug: 'live-prices', sub: 'Live futures, FX and yields',
    sheets: [{
      name: 'Live prices', title: 'Live prices',
      note: 'Futures from Yahoo Finance, delayed about 10 minutes. Rows marked Live are the Yahoo price moved by the matching Hyperliquid contract since then: an estimate, not an exchange quote.',
      cols: [{ h: 'Market', w: 14 }, { h: 'Contract', w: 40 }, { h: 'Symbol', w: 10 }, { h: 'Price', w: 11, num: '#,##0.00##' }, { h: 'Unit', w: 11 }, { h: 'Change', w: 10, num: '#,##0.00##', tone: signTone }, { h: 'Change %', w: 10, num: '0.00%', tone: signTone }, { h: 'Day low', w: 10, num: '#,##0.00##' }, { h: 'Day high', w: 10, num: '#,##0.00##' }, { h: 'Prior settle', w: 12, num: '#,##0.00##' }, { h: 'Last trade (New York)', w: 24 }, { h: 'Feed', w: 22 }],
      rows: list.map((q) => [q.code, q.name, q.symbol, q.price, q.unit === 'index' ? '' : q.unit, r4(q.chg), q.chgPct == null ? null : q.chgPct / 100, q.low, q.high, q.prev, ET(q.time), q.hl ? 'Live: Yahoo + Hyperliquid move' : 'Yahoo Finance']),
    }],
  }
}

// Prediction markets: one row per outcome
export function oddsSpec(markets, liveFor = () => null) {
  const rows = []
  for (const m of markets) {
    const outs = liveFor(m.id) || m.rows || []
    for (const r of outs) {
      const d = r.chg1d ?? (r.prev != null ? r.p - r.prev : null)
      rows.push([m.group, m.venue, m.title, r.label, r.p, d == null ? null : Math.round(d * 1000) / 10, m.median ?? null, m.closes ? ET(m.closes) : null, m.volume ?? null, m.url])
    }
  }
  return {
    slug: markets.length === 1 ? markets[0].title : 'market-odds', sub: 'Prediction-market odds: what traders price, not our view',
    sheets: [{
      name: 'Odds', title: 'Prediction-market odds',
      cols: [{ h: 'Group', w: 10 }, { h: 'Venue', w: 11 }, { h: 'Market', w: 44, wrap: true, pw: 3 }, { h: 'Outcome', w: 22, pw: 1.5 }, { h: 'Probability', w: 11, num: '0.0%', show: (v) => `${Math.round(v * 100)}%` }, { h: '1-day change (pts)', w: 12, num: '+0.0;-0.0;0', tone: signTone }, { h: 'Market-implied', w: 12, num: '#,##0.00' }, { h: 'Closes (New York)', w: 22 }, { h: 'Volume (US$)', w: 13, num: '#,##0', dp: 0 }, { h: 'Link', w: 40, pdf: false }],
      rows,
    }],
  }
}

// Live spreads: the value, the formula, and each leg
export function spreadsSpec(spreads) {
  const feed = (l) => (l.basis ? BASIS[l.basis] : l.hl ? 'Live (3-second feed)' : l.time ? `Yahoo, ${ET(l.time)}` : '')
  return {
    slug: 'live-spreads', sub: 'Worked out from the live prices, leg by leg. Change is against the same formula at the prior settlements.',
    stats: spreads.slice(0, 6).map((x) => [x.name, `${x.level ? fmt(x.value, x.unit) : sgn(x.value, x.unit)} ${x.unit}`, x.level ? null : signTone(x.chg)]),
    sheets: [{
      name: 'Spreads', title: 'Live spreads',
      cols: [{ h: 'Group', w: 10 }, { h: 'Spread', w: 22 }, { h: 'What', w: 26 }, { h: 'Formula', w: 36, wrap: true, pw: 2.2 }, { h: 'Value', w: 11, num: '#,##0.00##' }, { h: 'Unit', w: 11 }, { h: 'At prior settle', w: 13, num: '#,##0.00##' }, { h: 'Change', w: 10, num: '#,##0.00##', tone: signTone }],
      rows: spreads.map((x) => [x.group, x.name, x.note, x.formula, r4(x.value), x.unit, r4(x.settle), r4(x.chg)]),
    }, {
      name: 'Legs', title: 'The legs behind each spread', pdf: false,
      cols: [{ h: 'Spread', w: 22 }, { h: 'Leg', w: 14 }, { h: 'Price', w: 12, num: '#,##0.00##' }, { h: 'Unit', w: 11 }, { h: 'Priced off', w: 34 }],
      rows: spreads.flatMap((x) => x.legs.map((l) => [x.name, l.code, r4(l.price), l.unit || x.unit, feed(l)])),
    }],
  }
}

// Forward curves: every listed month of each curve, live against the prior settle
export function curvesSpec(futures, curves, spreads, pick) {
  const NAME = { wti: 'WTI crude', brent: 'Brent crude', brent_ice: 'ICE Brent', ng: 'Natural gas' }
  const keys = ['wti', 'brent', 'brent_ice', 'ng'].filter((k) => futures?.[k]?.points?.length >= 2)
  const rowsOf = (k) => (curves?.[k]?.points || futures[k].points).map((p) => ({ ...p, now: p.live ?? p.price }))
  const sheets = keys.map((k) => {
    const f = futures[k], u = f.unit
    return {
      name: `${NAME[k]} curve`, title: `${f.name || NAME[k]} (${u})`,
      note: f.source ? `Source: ${f.source.name}. Live: a month that traded today is its Yahoo price moved with the front month; one that did not is its prior settle moved with the front month.` : null,
      cols: [{ h: 'Contract', w: 12 }, { h: 'Code', w: 8 }, { h: 'Live', w: 11, num: numFmt(u) }, { h: 'Prior settle', w: 12, num: numFmt(u) }, CHG('Change', u), NUM('Week ago', u, 11), { h: 'Priced off', w: 28 }, DATE('Last trading day')],
      rows: rowsOf(k).map((p) => [p.contract, p.ym != null && ROOT[k] ? contractCode(ROOT[k], p.ym) : '', r4(p.now), r4(p.settle), p.settle != null && p.now != null ? r4(p.now - p.settle) : null, r4(p.weekAgo), BASIS[p.basis] || '', p.expiry || null]),
    }
  })
  const cal = (spreads || []).filter((x) => x.cal)
  if (cal.length) {
    sheets.push({
      name: 'Calendar spreads', title: 'Calendar spreads, near minus far (above zero is backwardation)',
      cols: [{ h: 'Curve', w: 14 }, { h: 'Spread', w: 24 }, { h: 'Formula', w: 22 }, { h: 'Live', w: 11, num: '#,##0.00##' }, { h: 'At prior settle', w: 13, num: '#,##0.00##' }, { h: 'Change', w: 10, num: '#,##0.00##', tone: signTone }, { h: 'Unit', w: 11 }],
      rows: cal.map((x) => [NAME[x.cal] || x.cal, x.name, x.formula, r4(x.value), r4(x.settle), r4(x.chg), x.unit]),
    })
  }
  const k = keys.includes(pick) ? pick : keys[0]
  const pts = k ? rowsOf(k).filter((p) => p.ym != null).slice(0, 36) : []
  const line = (name, f, extra) => ({ name, data: pts.filter((p) => f(p) != null).map((p) => [ymIso(p.ym), f(p)]), ...extra })
  return {
    slug: 'forward-curves', sub: `${keys.map((x) => NAME[x]).join(', ')}: every listed month`,
    chart: pts.length > 1 ? { unit: futures[k].unit, lines: [line('Live', (p) => p.now), line('Prior settle', (p) => p.settle, { dash: [6, 5] }), line('A week ago', (p) => p.weekAgo, { dash: [2, 4] })].filter((l) => l.data.length) } : null,
    sheets,
  }
}

// EIA weekly balances
export function balanceSpec(b, groups) {
  const rows = b.rows.filter((r) => !groups || groups.includes(r.group))
  return {
    slug: groups ? `us-oil-${groups.join('-')}` : 'us-oil-balances', sub: `EIA weekly · week to ${b.week}`, source: b.source, asOf: b.week, stale: b.stale,
    sheets: [{
      name: 'Balances', title: `US oil balances, week to ${b.week}`,
      cols: [{ h: 'Group', w: 10 }, { h: 'Series', w: 34 }, { h: 'Unit', w: 9 }, { h: 'Latest', w: 12, num: '#,##0.0' }, { h: 'Week before', w: 12, num: '#,##0.0' }, { h: 'Week change', w: 12, num: '+#,##0.0;-#,##0.0;0' }, { h: 'Year ago', w: 12, num: '#,##0.0' }],
      rows: rows.map((r) => [r.group, r.label, r.unit, r.cur, r.prev ?? null, r.chg, r.yearAgo]),
      note: b.source ? `Source: ${b.source.name}, ${b.source.url}` : null,
    }],
  }
}

export function storageSpec(st) {
  return {
    slug: 'us-gas-storage', sub: `EIA weekly · week to ${st.week}`, source: st.source, asOf: st.week, stale: st.stale,
    stats: [['Working gas', `${fmt(st.stocks, 'Bcf')} Bcf`], ['Week change', `${sgn(st.net_change, 'Bcf')} Bcf`], ['vs 5-year average', `${sgn(st.vs_five_year_pct, '%')}%`], ['vs a year ago', `${sgn(st.vs_year_ago_pct, '%')}%`]],
    sheets: [{
      name: 'Gas storage', title: `US working gas in storage, week to ${st.week}`,
      cols: [DATE('Week'), { h: 'Working gas (Bcf)', w: 16, num: '#,##0' }, { h: 'Week change (Bcf)', w: 16, num: '+#,##0;-#,##0;0' }, { h: '5-year average (Bcf)', w: 18, num: '#,##0' }, { h: 'vs 5-year (%)', w: 13, num: '+0.0;-0.0;0' }, { h: 'Year ago (Bcf)', w: 14, num: '#,##0' }, { h: 'vs year ago (%)', w: 14, num: '+0.0;-0.0;0' }],
      rows: [[st.week, st.stocks, st.net_change, st.five_year_avg ?? null, st.vs_five_year_pct, st.year_ago ?? null, st.vs_year_ago_pct]],
      note: st.source ? `Source: ${st.source.name}, ${st.source.url}` : null,
    }],
  }
}

// Two series compared on their shared dates
export function compareSpec({ na, nb, rows, unit, same, corr, nObs }) {
  return {
    slug: `compare-${na}-${nb}`, sub: same ? `${na} and ${nb}, ${unit}` : `${na} and ${nb}, indexed to 100`,
    stats: [['Correlation, 90 days', corr == null ? '—' : corr.toFixed(2)], ['Shared days', String(nObs ?? rows.length)]],
    chart: { unit: same ? unit : 'index', lines: same
      ? [{ name: na, data: rows.map(([d, a]) => [d, a]) }, { name: nb, data: rows.map(([d, , b]) => [d, b]) }]
      : [{ name: na, data: rows.map(([d, a]) => [d, (a / rows[0][1]) * 100]) }, { name: nb, data: rows.map(([d, , b]) => [d, (b / rows[0][2]) * 100]) }] },
    sheets: [{
      name: 'Compare', title: `${na} and ${nb}`,
      cols: [DATE(), { h: na, w: 14, num: '#,##0.00##' }, { h: nb, w: 14, num: '#,##0.00##' }, ...(same ? [{ h: `${na} minus ${nb}`, w: 16, num: '#,##0.00##', tone: signTone }] : [])],
      rows: rows.map(([d, a, b]) => [d, a, b, ...(same ? [r4(a - b)] : [])]),
    }],
  }
}

export function insightsSpec(list, name) {
  return {
    slug: `${name}-insights`, sub: `${name}: computed from the series' own history`,
    sheets: [{ name: 'Insights', title: `Insights: ${name}`, cols: [{ h: 'Insight', w: 18 }, { h: 'Headline', w: 40, wrap: true, pw: 2 }, { h: 'Detail', w: 80, wrap: true, pw: 4 }], rows: list.map((x) => [x.k, x.h, x.t]) }],
  }
}

// The Markets list: every instrument with its last value
export function instrumentsSpec(rows) {
  return {
    slug: 'markets', sub: 'Every instrument on Intel',
    sheets: [{
      name: 'Markets', title: 'Markets: every instrument',
      cols: [{ h: 'Group', w: 16 }, { h: 'Market', w: 18 }, { h: 'Code', w: 8 }, { h: 'Name', w: 50, wrap: true, pw: 3 }, { h: 'Last', w: 11, num: '#,##0.00##' }, { h: 'Unit', w: 11 }, { h: 'Change', w: 10, num: '#,##0.00##', tone: signTone }, { h: 'Change %', w: 10, num: '0.00%', tone: signTone }, DATE('As of'), { h: 'Frequency', w: 10 }, { h: 'Source', w: 30 }],
      rows,
    }],
  }
}

// —— CMA ——
const KIND = { settled: 'Settled', 'live front': 'Live front', 'next contract': 'Next contract', missing: 'No close' }
const dayCols = (u) => [DATE('Day'), { h: 'Contract', w: 12 }, NUM('Price', u, 11), { h: 'Status', w: 14 }, NUM('Running average', u, 15), { h: 'C$/bbl', w: 11, num: '#,##0.00' }]
const dayRows = (rows, cad) => rows.map((r) => [r.d, r.contract, r4(r.v), KIND[r.kind] || r.kind, r4(r.avg), r.v == null || cad == null ? null : r4(r.v * cad)])

export function cmaMonthSpec({ cur, thisM, prevM, cad, u = 'US$/bbl' }) {
  const set = thisM.rows.filter((r) => r.v != null)
  return {
    slug: `wti-cma-${keyName(cur).replace(' ', '-')}`, sub: `WTI calendar-month average, ${keyName(cur)}: settled days locked, today live, the rest at the live curve`,
    stats: [['Projected average', `${fmt(thisM.proj, u)} ${u}`], ['At prior settlements', `${fmt(thisM.projSettle, u)} ${u}`], ['Settled so far', `${fmt(thisM.settledAvg, u)} (${thisM.nSettled} of ${thisM.rows.length} days)`],
      ['Projected, C$/bbl', cad == null || thisM.proj == null ? '—' : fmt(thisM.proj * cad, u)], [`${thisM.plan.near ? keyName(thisM.plan.near) : 'Front'} expires`, thisM.plan.expiry || '—']],
    chart: set.length > 1 ? { unit: u, lines: [{ name: 'Running average', data: set.filter((r) => r.avg != null).map((r) => [r.d, r.avg]) }, { name: 'Day price', data: set.map((r) => [r.d, r.v]), dash: [5, 4] }] } : null,
    sheets: [
      { name: `${keyName(cur)} by day`, title: `WTI CMA, ${keyName(cur)}, day by day`, cols: dayCols(u), rows: dayRows(thisM.rows, cad),
        note: 'Settled: the prompt contract\'s settlement that day. Live front: today at the live price. Next contract and later days: the live curve.' },
      ...(prevM?.rows?.length ? [{ name: `${keyName(cur - 1)} by day`, title: `WTI CMA, ${keyName(cur - 1)}, settled`, cols: dayCols(u), rows: dayRows(prevM.rows.filter((r) => r.kind === 'settled'), cad) }] : []),
    ],
  }
}

export function cmaPathSpec({ cur, path, projSettle, slope, u = 'US$/bbl' }) {
  return {
    slug: `wti-cma-${keyName(cur).replace(' ', '-')}-intraday`, sub: 'The projected month average through today, as the front month traded',
    stats: [['Now', `${fmt(path.at(-1)?.[1], u)} ${u}`], ['At prior settlements', `${fmt(projSettle, u)} ${u}`], ['Move per US$1 on the front', slope == null ? '—' : `US$${slope.toFixed(2)}`]],
    sheets: [{
      name: 'Today', title: `Projected ${keyName(cur)} average, today`,
      cols: [{ h: 'Time (New York)', w: 24 }, NUM('Projected average', u, 17), NUM('At prior settlements', u, 18), CHG('Change', u)],
      rows: path.map(([t, v]) => [ET(new Date(t).toISOString()), r4(v), r4(projSettle), r4(v - projSettle)]),
    }],
  }
}

export function cmaForwardSpec({ months, cad, u = 'US$/bbl' }) {
  const M3 = 6.2898
  return {
    slug: 'wti-cma-forward', sub: `${months.length} months of WTI calendar-month averages at live prices`,
    stats: months.slice(0, 4).map((x) => [keyName(x.key), `${fmt(x.live, u)} ${u}`]),
    chart: { unit: u, lines: [{ name: 'Live', data: months.map((x) => [ymIso(x.key), x.live]) }, { name: 'Prior settle', data: months.filter((x) => x.settle != null).map((x) => [ymIso(x.key), x.settle]), dash: [6, 5] }] },
    sheets: [{
      name: 'Forward CMA', title: 'WTI forward calendar-month averages',
      note: 'Each month blends its two prompt contracts by trading days. Priced off: Live and Traded months are market prices; Prior settle + front-month move is a model; Interpolated months sit between two listed contracts.',
      cols: [DATE('Month'), { h: 'Near contract', w: 13 }, { h: 'Days on near', w: 12, num: '0', dp: 0 }, { h: 'Next contract', w: 13 }, { h: 'Days on next', w: 12, num: '0', dp: 0 }, NUM('Prior settle', u, 12), NUM('Live', u, 11), CHG('Change', u), { h: 'Priced off', w: 28 }, { h: 'C$/bbl', w: 11, num: '#,##0.00' }, { h: 'C$/m³', w: 11, num: '#,##0.00' }],
      rows: months.map((x) => [ymIso(x.key), x.plan?.near != null ? keyName(x.plan.near) : '', x.plan?.nNear ?? null, x.plan?.next != null ? keyName(x.plan.next) : '', x.plan?.nNext ?? null, r4(x.settle), r4(x.live), x.settle != null ? r4(x.live - x.settle) : null, x.current ? 'This month, settled days included' : BASIS[x.basis] || '', cad == null ? null : r4(x.live * cad), cad == null ? null : r4(x.live * cad * M3)]),
    }],
  }
}

export function cmaStripsSpec({ strips, cad, u = 'US$/bbl' }) {
  return {
    slug: 'wti-strips', sub: 'WTI strip averages at live prices',
    stats: strips.slice(0, 4).map((x) => [x.id, `${fmt(x.live, u)} ${u}`]),
    sheets: [{
      name: 'Strips', title: 'WTI strip averages',
      cols: [{ h: 'Strip', w: 12 }, { h: 'Months', w: 22 }, NUM('Live', u, 11), NUM('Prior settle', u, 12), CHG('Change', u), { h: 'C$/bbl', w: 11, num: '#,##0.00' }],
      rows: strips.map((x) => [x.id, x.label, r4(x.live), r4(x.settle), x.settle != null ? r4(x.live - x.settle) : null, cad == null ? null : r4(x.live * cad)]),
    }],
  }
}

// Daily settlements: one sheet per product, every listed month, with prior days and the live price
export function settlementsSpec(list) {
  const sheets = list.map(({ id, name, u, rows, prior, tradeDate, cme, liveOf, basisOf }) => ({
    name: `${name} settlements`, title: `${name}: settlements for ${tradeDate}${cme ? ' (CME Group)' : ' (NYMEX via Yahoo Finance)'}`,
    note: cme ? 'Official CME Group settlements.' : 'End-of-day NYMEX contract prices from Yahoo Finance; they track the official CME settlement and can differ by a cent or two.',
    cols: [{ h: 'Contract', w: 12 }, { h: 'Code', w: 8 }, NUM(`Settle ${tradeDate}`, u, 14), CHG('Change', u), NUM('Live', u, 11), CHG('Live vs settle', u, 13), { h: 'Live priced off', w: 26 },
      ...prior.map((d) => NUM(`Settle ${d}`, u, 14)), NUM('Open', u, 10), NUM('High', u, 10), NUM('Low', u, 10), { h: 'Volume', w: 11, num: '#,##0', dp: 0 }, ...(cme ? [{ h: 'Open interest', w: 13, num: '#,##0', dp: 0 }] : []), DATE('Last trading day')],
    rows: rows.map((r) => {
      const lv = liveOf(r.ym)
      return [r.contract, contractCode(ROOT[id], r.ym), r.settle, r4(r.change), r4(lv), lv != null && r.settle != null ? r4(lv - r.settle) : null, BASIS[basisOf(r.ym)] || '',
        ...prior.map((d) => r.by?.get(d) ?? null), r.open ?? null, r.high ?? null, r.low ?? null, r.volume ?? null, ...(cme ? [r.oi ?? null] : []), r.expiry || null]
    }),
  }))
  const first = list[0]
  return {
    slug: 'daily-settlements', sub: `Settlements for ${first?.tradeDate || '—'}: ${list.map((x) => x.name).join(', ')}`,
    stats: list.map((x) => [`${x.name} front`, `${fmt(x.rows[0]?.settle, x.u)} ${x.u}`]),
    sheets,
  }
}

// Technicals screener
export function screenerSpec(rows) {
  return {
    slug: 'technical-signals', sub: 'Every series, by technical score',
    sheets: [{
      name: 'Signals', title: 'Technical signals, every series',
      note: 'Rules applied to past daily prices. They describe the past; they are not forecasts.',
      cols: [{ h: 'Series', w: 18 }, { h: 'Group', w: 16 }, { h: 'Verdict', w: 14 }, { h: 'Score', w: 9, num: '+0.00;-0.00;0', tone: signTone }, { h: 'Trend', w: 9, num: '+0;-0;0', tone: signTone }, { h: 'Momentum', w: 10, num: '+0;-0;0', tone: signTone }, { h: 'RSI', w: 8, num: '0' }],
      rows,
    }],
  }
}
