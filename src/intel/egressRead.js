// The plain-language read at the top of the Egress view. Every sentence is worked out from the
// data, so it changes when the data changes. d: egress.json. Returns [{ q, a, why }].
const n0 = (v) => Math.round(Math.abs(v)).toLocaleString('en-US')
const usd = (v) => `US$${Math.abs(v).toFixed(2)}`
export const mon = (iso, long) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: long ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' })
const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
const back = (iso, k) => { const x = new Date(`${iso}T00:00:00Z`); x.setUTCMonth(x.getUTCMonth() - k); return x.toISOString().slice(0, 10) }
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length
const moved = (v) => (Math.abs(v) < 25 ? 'was flat' : `${v > 0 ? 'rose' : 'fell'} ${n0(v)} kb/d`)

// the three pipelines added up, for months when all three report
export function totals(d) {
  const by = {}
  for (const r of d.pipes) { const x = (by[r.date] ||= { date: r.date, throughput: 0, capacity: 0, unfilled: 0, n: 0 }); x.throughput += r.throughput; x.capacity += r.capacity; x.unfilled += r.unfilled; x.n += 1 }
  return Object.values(by).filter((x) => x.n === 3).sort((a, b) => (a.date < b.date ? -1 : 1))
}

export function readEgress(d) {
  const l = d.latest, at = l.month, m = Object.fromEntries(d.monthly.map((r) => [r.date, r])), M = mon(at, true)
  const out = []

  // 1. Is there room? Mainline cuts first: total use hides a full line.
  const T = totals(d), t = T.at(-1), more = T.slice(0, -1).filter((x) => x.unfilled >= t.unfilled).at(-1)
  const since = !more ? `the most since at least ${mon(T[0].date, true)}` : T.length - 1 - T.indexOf(more) > 6 ? `the most since ${mon(more.date, true)}` : null
  const tight = l.cut_pct >= 5
  out.push({
    q: 'Is there room on the pipelines?',
    a: tight ? `No. The Mainline turned away ${l.cut_pct.toFixed(0)}% of requested volume in ${M}.` : l.cut_pct >= 1 ? `Some. Cuts were small in ${M}.` : `Yes. The Mainline turned nothing away in ${M}.`,
    why: `${n0(l.unfilled)} kb/d of space went unused across the three lines${since ? `, ${since}` : ''}. The 12-month peak was ${mon(l.peak_month, true)}, when the Mainline cut ${l.peak_cut_pct.toFixed(0)}% of requests.`,
  })

  // 2. Why: supply or space, against the same month a year earlier so the season drops out
  const y = T.find((x) => x.date === back(at, 12))
  const P = Object.fromEntries((d.mainline_products || []).map((r) => [r.date, r])), pn = P[at], py = P[back(at, 12)]
  if (y) {
    const dt = t.throughput - y.throughput, dc = t.capacity - y.capacity
    out.push({
      q: 'What changed?',
      a: dt < -25 && dc > 25 ? 'Less crude moved, and there was more space for it.' : dt < -25 ? 'Less crude moved.' : dc > 25 && dt < dc ? 'Space grew faster than shipments.' : dt > 25 && dt >= dc ? 'Shipments grew into the space.' : 'Little moved.',
      why: `Against ${mon(y.date, true)}, shipments ${dt < 0 ? 'fell' : 'rose'} ${n0(dt)} kb/d and available space ${dc < 0 ? 'fell' : 'grew'} ${n0(dc)}.${pn && py ? ` On the Mainline, heavy ${moved(pn.heavy - py.heavy)} and light ${moved(pn.light - py.light)}.` : ''}`,
    })
  }

  // 3. Is egress what is moving WCS? Compare the direction of each in the last month with both.
  const px = Object.fromEntries(d.prices_monthly.map((r) => [r.date, r])), a = px[at], b = px[back(at, 1)], mb = m[back(at, 1)]
  if (a && b && mb) {
    const w = a.discount - b.discount, c = l.cut_pct - mb.cut_pct
    const wide = w > 0.75, narrow = w < -0.75, more2 = c > 1, less = c < -1
    const after = d.prices_daily.filter((r) => r.date >= back(at, -1)), pk = after.length ? after.reduce((q, r) => (r.discount > q.discount ? r : q)) : null
    out.push({
      q: 'Are pipelines driving the WCS differential?',
      a: wide && less ? `Not in ${M}. Space opened up, and WCS still got weaker.` : wide && more2 ? `It fits. Cuts grew and WCS got weaker in ${M}.` : narrow && less ? `It fits. Cuts eased and WCS got stronger in ${M}.` : narrow && more2 ? `Not in ${M}. Cuts grew, and WCS still got stronger.` : `No clear link in ${M}.`,
      why: `The discount to WTI went from ${usd(b.discount)} to ${usd(a.discount)} while Mainline cuts went from ${mb.cut_pct.toFixed(1)}% to ${l.cut_pct.toFixed(1)}%.${pk && pk.discount - a.discount > 2 ? ` It then reached ${usd(pk.discount)} on ${day(pk.date)}. Pipeline data for that period is not out, so the cause cannot be read here yet.` : ''}`,
    })
  }

  // 4. Where the barrels go: last 12 months against the first 12 on file
  const D = d.destinations_monthly || []
  if (D.length >= 30) {
    const avg = (rows, k) => mean(rows.map((r) => r[k]).filter((v) => v != null)), A = D.slice(0, 12), Z = D.slice(-12)
    const g0 = avg(A, 'PADD 3 Gulf Coast'), g1 = avg(Z, 'PADD 3 Gulf Coast'), o0 = avg(A, 'Outside the US'), o1 = avg(Z, 'Outside the US')
    out.push({
      q: 'Where are the barrels going?',
      a: o1 > g1 && o0 < g0 ? 'Overseas now takes more than the US Gulf Coast.' : `The Gulf Coast takes ${n0(g1)} kb/d, overseas ${n0(o1)}.`,
      why: `Exports outside the US went from ${n0(o0)} kb/d in the 12 months to ${mon(A.at(-1).date, true)} to ${n0(o1)} in the latest 12. Exports to the Gulf Coast went from ${n0(g0)} to ${n0(g1)}.`,
    })
  }
  return out
}
