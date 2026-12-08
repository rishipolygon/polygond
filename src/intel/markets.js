// Open / closed status for the markets most users watch. Times are New York
// time. Holidays: NYSE and TSX full-day closures for 2026–2027 (early closes
// and CME holiday schedules are not modelled).
const NY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

function ny(t) {
  const p = Object.fromEntries(NY.formatToParts(t).map((x) => [x.type, x.value]))
  return { day: DAYS[p.weekday], date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) }
}

const NYSE_HOL = new Set(['2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
  '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24'])
const TSX_HOL = new Set(['2026-01-01', '2026-02-16', '2026-04-03', '2026-05-18', '2026-07-01', '2026-08-03', '2026-09-07', '2026-10-12', '2026-12-25', '2026-12-28',
  '2027-01-01', '2027-02-15', '2027-03-26', '2027-05-24', '2027-07-01', '2027-08-02', '2027-09-06', '2027-10-11', '2027-12-27', '2027-12-28'])

const cash = (hol) => ({ day, date, min }) => day >= 1 && day <= 5 && !hol.has(date) && min >= 570 && min < 960 // 9:30–16:00

export const MARKETS = [
  // CME Globex energy (NYMEX WTI, Henry Hub): Sun 18:00 – Fri 17:00, daily break 17:00–18:00
  { id: 'nymex', name: 'NYMEX', note: 'WTI and Henry Hub futures, CME Globex', open: ({ day, min }) => {
    if (day === 6) return false
    if (day === 0) return min >= 1080
    if (day === 5) return min < 1020
    return min < 1020 || min >= 1080
  } },
  { id: 'nyse', name: 'NYSE', note: 'New York Stock Exchange, 9:30 a.m. to 4 p.m. New York time', open: cash(NYSE_HOL) },
  { id: 'tsx', name: 'TSX', note: 'Toronto Stock Exchange, 9:30 a.m. to 4 p.m. Toronto time', open: cash(TSX_HOL) },
]

function until(ms) {
  const m = Math.max(1, Math.round(ms / 60000))
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h}h ${m % 60}m`
  return `${Math.round(h / 24)}d`
}

// Status of each market at time t, with the time to the next open or close.
export function marketStatus(t = Date.now()) {
  return MARKETS.map((m) => {
    const open = m.open(ny(t))
    let next = null
    for (let s = 1; s <= 6 * 24 * 12; s++) { // 5-minute steps, up to 6 days
      const u = Math.ceil(t / 300000) * 300000 + (s - 1) * 300000
      if (m.open(ny(u)) !== open) { next = u; break }
    }
    return { ...m, isOpen: open, label: next ? `${open ? 'closes' : 'opens'} in ${until(next - t)}` : '' }
  })
}
