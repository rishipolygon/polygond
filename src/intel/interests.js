// Topics a user picks at first sign-in. The overview is built from them,
// so each user sees only what they follow.
export const TOPICS = [
  { id: 'crude', label: 'Crude oil', hint: 'WTI and Brent crude, Brent–WTI, forward curves', kpis: ['wti_f1|wti', 'brent_f1|brent'], chart: ['wti_f1|wti', 'brent_f1|brent', 'brent_wti_f|brent_wti', 'wti'], odds: ['k_wti', 'p_crude'] },
  { id: 'heavy', label: 'Canadian heavy', hint: 'WCS and the WCS–WTI spread', kpis: ['wcs_wti'], chart: ['wcs_wti', 'wcs'] },
  { id: 'refining', label: 'Refining and products', hint: 'Gasoline, diesel, refining margin (3-2-1 crack)', kpis: ['crack_321f|crack_321', 'rb_f1|us_gasoline'], chart: ['crack_321f|crack_321', 'rb_f1', 'ho_f1', 'us_gasoline'], odds: ['k_gas'] },
  { id: 'gas', label: 'Natural gas', hint: 'Henry Hub, European (TTF) and Alberta gas, storage', kpis: ['ng_f1|henry_hub', 'ab_gas'], chart: ['ng_f1|henry_hub', 'ttf_f1', 'henry_hub', 'ab_gas'], cards: ['storage'], odds: ['p_what-price-will-ng'] },
  { id: 'equities', label: 'Canadian energy stocks', hint: 'TSX energy, Canadian Natural, Suncor, Cenovus, Enbridge', kpis: ['eq_xeg', 'eq_cnq'], chart: ['eq_xeg', 'eq_cnq', 'eq_su', 'eq_cve', 'eq_enb'] },
  { id: 'balances', label: 'Stocks and trade', hint: 'EIA stocks, imports, exports', cards: ['stocks'] },
  { id: 'fx', label: 'FX', hint: 'US dollar in C$, euro, US dollar index', kpis: ['cad_usd', 'dxy|eur_usd'], chart: ['cad_usd', 'eur_usd', 'dxy|usd_broad'] },
  { id: 'rates', label: 'Rates and the Fed', hint: 'Fed funds, Treasuries, 2s10s', kpis: ['ust_10y', 'fed_funds'], chart: ['ust_10y', 'ust_2y', 'curve_2s10s'], odds: ['k_fed', 'p_fed'] },
  { id: 'macro', label: 'Macro and sentiment', hint: 'Consumer sentiment, inflation, recession', kpis: ['umcsent'], cards: ['sentiment'], odds: ['k_rec', 'k_cpi', 'p_us-recession'] },
  { id: 'odds', label: 'Prediction markets', hint: 'Kalshi and Polymarket odds', odds: ['*'] },
]

export const MIN_PICK = 3
const DEFAULT = { kpis: ['wti_f1|wti', 'brent_f1|brent', 'wcs_wti', 'crack_321f|crack_321', 'ng_f1|henry_hub', 'cad_usd'], chart: ['wti_f1|wti', 'brent_f1|brent', 'wcs_wti', 'crack_321f|crack_321', 'ng_f1|henry_hub'], cards: ['stocks', 'storage', 'sentiment'], odds: ['k_fed', 'k_rec', 'k_wti', 'k_gas'] }

const uniq = (a) => [...new Set(a)]

// Returns the overview layout for a list of topic ids. No list means the default layout.
// 'a|b' means a if it has data, else b (futures first, spot as the fallback)
export function layoutFor(ids, series, markets) {
  const has = (k) => series?.[k]?.data?.length
  const pick = (list) => uniq(list.map((t) => t.split('|').find(has)).filter(Boolean))
  const picked = TOPICS.filter((t) => ids?.includes(t.id))
  if (!picked.length) return { ...DEFAULT, kpis: pick(DEFAULT.kpis), chart: pick(DEFAULT.chart), topics: [] }
  let kpis = pick(picked.flatMap((t) => t.kpis || []))
  if (kpis.length < 4) kpis = uniq([...kpis, ...pick(DEFAULT.kpis)])
  const chart = pick(picked.flatMap((t) => t.chart || []))
  const cards = uniq(picked.flatMap((t) => t.cards || []))
  const wantAll = picked.some((t) => t.odds?.includes('*'))
  const keys = uniq(picked.flatMap((t) => t.odds || []))
  const ok = (markets || []).filter((m) => !m.error && m.rows?.length)
  let odds = wantAll ? ok.map((m) => m.id) : ok.filter((m) => keys.some((k) => m.id === k || m.id.startsWith(k))).map((m) => m.id)
  // Keep the cards even: fill short lists from the default set.
  odds = uniq([...odds, ...DEFAULT.odds]).filter((id) => ok.some((m) => m.id === id))
  return {
    kpis: kpis.slice(0, 6),
    chart: chart.length ? chart.slice(0, 6) : pick(DEFAULT.chart),
    cards: cards.length >= 2 ? cards : uniq([...cards, ...DEFAULT.cards]),
    odds: odds.slice(0, 4),
    topics: picked,
  }
}
