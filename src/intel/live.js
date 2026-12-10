import { useEffect, useRef, useState } from 'react'
import { HL_COINS, MAX_ANCHOR_AGE, hlNow, hlAt, estimate, cmeOpen, tradeDay, rollDay } from './hl.js'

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
        // 'no-cache' revalidates with the ETag: a 304 costs a few hundred bytes, not the 200 KB file
        const r = await fetch('/data/dashboard.json', { cache: 'no-cache' })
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
    window.addEventListener('pi-refresh', load) // a Refresh button asks for a check right now
    return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pi-refresh', load) }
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

// Hyperliquid every 3 seconds (see hl.js). Returns { at, est: { key: { price, coin, mid, anchor } } }.
// Anchors (Hyperliquid at each Yahoo quote time) are read once per quote.
export const HL_MS = 3_000
export function useHyperliquid(live) {
  const [hl, setHl] = useState(null)
  const anchors = useRef(new Map()) // `${coin}@${time}` → { v, at }; a miss is retried after a minute
  const liveRef = useRef(live), tickRef = useRef(null)
  // first data load: ask Hyperliquid at once instead of waiting for the next tick
  useEffect(() => { const first = !liveRef.current && live; liveRef.current = live; if (first) tickRef.current?.() }, [live])
  useEffect(() => {
    let alive = true, busy = false, fails = 0, wait = 0
    async function tick() {
      const L = liveRef.current
      if (busy || document.hidden || !L) return
      if (wait > 0) { wait--; return }
      // Globex shut: no estimate, and no polling
      if (!cmeOpen(new Date().toISOString())) { setHl((h) => (h ? null : h)); return }
      busy = true
      try {
        const now = await hlNow()
        const est = {}
        for (const [k, coin] of Object.entries(HL_COINS)) {
          const q = L[k], n = now[coin]
          if (!q?.price || !q.time || !n) continue
          // Yahoo quote older than the candles Hyperliquid keeps: no anchor
          if (Date.now() - Date.parse(q.time) > MAX_ANCHOR_AGE) continue
          // contract roll days: Yahoo and Hyperliquid may be on different months
          if (rollDay(coin, tradeDay(new Date().toISOString()))) continue
          const key = `${coin}@${q.time}`
          const got = anchors.current.get(key)
          if (!got || (got.v == null && Date.now() - got.at > 6e4)) anchors.current.set(key, { v: await hlAt(coin, q.time).catch(() => null), at: Date.now() })
          const anchor = anchors.current.get(key).v
          const price = estimate(q, n, anchor, coin)
          if (price != null) est[k] = { price, coin, mid: n.mid, anchor }
        }
        fails = 0
        if (alive) setHl({ at: new Date().toISOString(), est })
      } catch {
        fails++
        wait = Math.min(20, 2 ** fails) // back off: 2, 4, 8 … ticks
        if (alive && fails >= 3) setHl(null) // fall back to Yahoo
      } finally {
        busy = false
      }
    }
    tickRef.current = tick
    tick()
    const id = setInterval(tick, HL_MS)
    return () => { alive = false; clearInterval(id) }
  }, [])
  return hl
}
