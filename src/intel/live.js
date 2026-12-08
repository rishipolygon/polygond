import { useEffect, useState } from 'react'

// Live data for the Intel terminal.
//  - Every 10 seconds: re-read /data/dashboard.json (no cache). It changes when
//    the data job runs; prices from FRED, EIA and Alberta are end of day.
//  - Every 10 seconds: Polymarket odds straight from its public API (CORS-open),
//    so those cards move in real time between data-job runs.
export const REFRESH_MS = 10_000

const slugOf = (m) => (m.url || '').split('/event/')[1]

async function polyRefresh(markets) {
  const poly = markets.filter((m) => m.venue === 'Polymarket' && slugOf(m))
  if (!poly.length) return null
  const fresh = await Promise.all(poly.map(async (m) => {
    try {
      const r = await fetch(`https://gamma-api.polymarket.com/events?slug=${encodeURIComponent(slugOf(m))}`, { cache: 'no-store' })
      if (!r.ok) return null
      const [e] = await r.json()
      const rows = (e?.markets || []).filter((x) => !x.closed && x.active !== false).map((x) => {
        let p = null
        try { p = +JSON.parse(x.outcomePrices)[0] } catch { p = null }
        return { label: x.groupItemTitle || x.question, p: p == null ? null : Math.round(p * 1000) / 1000, chg1d: x.oneDayPriceChange == null ? null : +x.oneDayPriceChange }
      }).filter((x) => x.p != null)
      if (!rows.length) return null
      return [m.id, m.kind === 'binary' ? [{ ...rows[0], label: 'Yes' }] : rows.sort((a, b) => b.p - a.p).slice(0, 6)]
    } catch { return null }
  }))
  return new Map(fresh.filter(Boolean))
}

export function useLiveData() {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [tick, setTick] = useState(null) // time of the last successful refresh
  const [livePoly, setLivePoly] = useState(new Map())
  useEffect(() => {
    // per-effect flags (React dev mode mounts effects twice)
    let alive = true
    let busy = false
    async function load() {
      if (busy || document.hidden) return
      busy = true
      try {
        const r = await fetch(`/data/dashboard.json?t=${Date.now()}`, { cache: 'no-store' })
        if (!r.ok) throw new Error()
        const d = await r.json()
        if (!alive) return
        setData((old) => (old && old.generated === d.generated ? old : d))
        setFailed(false)
        setTick(Date.now())
        const lp = d.predictions?.markets ? await polyRefresh(d.predictions.markets) : null
        if (alive && lp) { setLivePoly(lp); setTick(Date.now()) }
      } catch {
        if (alive) setFailed(true)
      } finally {
        busy = false
      }
    }
    load()
    const id = setInterval(load, REFRESH_MS)
    const vis = () => !document.hidden && load()
    document.addEventListener('visibilitychange', vis)
    return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', vis) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { data, failed, tick, livePoly }
}

// seconds since the last refresh, re-rendered every second
export function useSince(t) {
  const [, force] = useState(0)
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 1000); return () => clearInterval(id) }, [])
  return t ? Math.max(0, Math.round((Date.now() - t) / 1000)) : null
}
