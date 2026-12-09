// Hyperliquid: free, keyless, CORS-open prices that trade 24/7. Its oil, gas,
// diesel, gold, S&P and euro contracts track the real markets but sit at a
// basis to the NYMEX/COMEX front month. So we do not show Hyperliquid's own
// price. We take its move since the last Yahoo quote and apply that move to
// the Yahoo price:  estimate = yahoo × (Hyperliquid now ÷ Hyperliquid at the Yahoo quote time).
// No React here, so the data job can run the same code as a check.

export const HL_API = 'https://api.hyperliquid.xyz/info'
export const HL_DEX = 'xyz'
// live key (Yahoo quote id) → Hyperliquid coin
export const HL_COINS = { wti: 'xyz:CL', brent: 'xyz:BRENTOIL', ng: 'xyz:NATGAS', ho: 'xyz:HO', gold: 'xyz:GOLD', spx: 'xyz:SP500', eur: 'xyz:EUR' }
const MIN_VOLUME = 250_000 // US$ traded in 24 h; quieter markets are left out
const MAX_MARK_ORACLE = 0.01 // mark more than 1% from the oracle: book is off, skip
const MAX_MOVE = 0.15 // a move over 15% since the anchor is treated as bad data

async function post(body, fetchImpl = fetch) {
  const r = await fetchImpl(HL_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(`Hyperliquid ${r.status}`)
  return r.json()
}

// Current mid for each coin we use, with volume and oracle checks.
export async function hlNow(fetchImpl) {
  const [meta, ctxs] = await post({ type: 'metaAndAssetCtxs', dex: HL_DEX }, fetchImpl)
  const want = new Set(Object.values(HL_COINS))
  const out = {}
  meta.universe.forEach((u, i) => {
    if (!want.has(u.name)) return
    const c = ctxs[i] || {}
    const mid = +(c.midPx ?? c.markPx), mark = +c.markPx, oracle = +c.oraclePx, vol = +c.dayNtlVlm
    if (!(mid > 0) || !(vol >= MIN_VOLUME)) return
    if (oracle > 0 && Math.abs(mark / oracle - 1) > MAX_MARK_ORACLE) return
    out[u.name] = { mid, mark, oracle, vol }
  })
  return out
}

// Hyperliquid price at a past moment: the close of the last 1-minute candle
// that started at or before it. Yahoo's quote time is the start of its last
// 5-minute bar and the price is the latest trade in that bar, so we read
// Hyperliquid 4 minutes after it (not past now).
export async function hlAt(coin, iso, fetchImpl) {
  const t0 = Date.parse(iso)
  if (!t0) return null
  const t = Math.min(t0 + 4 * 6e4, Date.now())
  const rows = await post({ type: 'candleSnapshot', req: { coin, interval: '1m', startTime: t - 30 * 6e4, endTime: t + 6e4 } }, fetchImpl)
  if (!Array.isArray(rows) || !rows.length) return null
  const before = rows.filter((r) => r.t <= t)
  const row = before.length ? before.at(-1) : rows[0]
  const v = +(before.length ? row.c : row.o)
  return v > 0 ? v : null
}

// Yahoo quote + Hyperliquid move → estimated live quote, or null.
export function estimate(q, now, anchor) {
  if (!q?.price || !now?.mid || !anchor) return null
  const r = now.mid / anchor
  if (!(Math.abs(r - 1) <= MAX_MOVE)) return null
  const price = q.price * r
  const d = q.price < 20 ? 4 : 2
  return Math.round(price * 10 ** d) / 10 ** d
}

// Put the estimates into the data's live quotes. Everything downstream
// (strip, charts, compare, spreads) then uses them.
export function applyHL(raw, hl) {
  if (!raw?.live || !hl?.at || !Object.keys(hl.est).length) return raw
  const live = { ...raw.live }
  for (const [k, e] of Object.entries(hl.est)) {
    const q = live[k]
    if (!q) continue
    const chg = q.prev != null ? e.price - q.prev : null
    live[k] = {
      ...q, price: e.price, time: hl.at,
      chg, chgPct: chg != null && q.prev ? (chg / q.prev) * 100 : null,
      high: q.high != null ? Math.max(q.high, e.price) : q.high, low: q.low != null ? Math.min(q.low, e.price) : q.low,
      path: q.path?.length ? [...q.path, [hl.at, e.price]] : q.path,
      hl: { coin: e.coin, mid: e.mid, anchor: e.anchor, base: q.price, baseTime: q.time },
    }
  }
  return { ...raw, live }
}
