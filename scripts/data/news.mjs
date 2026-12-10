// Oil and gas headlines for the Overview. Public RSS and Atom feeds only: the headline,
// the publisher, the time and the link. No article text is copied. A feed that fails
// or refuses the request is skipped; news never blocks a deploy.
const FEEDS = [
  ['BOE Report', 'https://boereport.com/feed/'],
  ['Pipeline Online', 'https://pipelineonline.ca/feed/'],
  ['Rigzone', 'https://www.rigzone.com/news/rss/rigzone_latest.aspx'],
  ['OilPrice.com', 'https://oilprice.com/rss/main'],
  ['EIA Today in Energy', 'https://www.eia.gov/rss/todayinenergy.xml'],
  ['Oil & Gas Journal', 'https://www.ogj.com/rss'],
  ['Natural Gas Intelligence', 'https://naturalgasintel.com/feed/'],
  ['Financial Post Energy', 'https://financialpost.com/category/commodities/energy/feed'],
  ['Hart Energy', 'https://www.hartenergy.com/rss'],
  ['CBC Calgary', 'https://www.cbc.ca/webfeed/rss/rss-canada-calgary'],
  ['Canada Energy Regulator', 'https://www.cer-rec.gc.ca/en/about/news-room/news-releases/rss.xml'],
  ['EIA Press', 'https://www.eia.gov/rss/press_rss.xml'],
  ['Offshore Engineer', 'https://www.oedigital.com/rss'],
  ['Energy Voice', 'https://www.energyvoice.com/feed/'],
  ['Natural Gas World', 'https://www.naturalgasworld.com/rss'],
  ['DOB Energy', 'https://www.dobenergy.com/rss'],
  ['S&P Global Commodity Insights', 'https://www.spglobal.com/commodityinsights/en/rss-feed/oil'],
]
const PER_FEED = 10, TOTAL = 60, MAX_AGE_DAYS = 5

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…' }
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '' }
  return ENT[e.toLowerCase()] ?? m
})
const clean = (s) => decode(decode((s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
const tag = (xml, name) => xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1]

export function parseFeed(xml, source) {
  const out = []
  for (const m of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const body = m[2]
    const title = clean(tag(body, 'title'))
    let url = clean(tag(body, 'link'))
    if (!url) url = decode(body.match(/<link[^>]*?href="([^"]+)"/i)?.[1] || '')
    const when = Date.parse(clean(tag(body, 'pubDate') || tag(body, 'published') || tag(body, 'updated') || tag(body, 'dc:date')))
    if (!title || title.length > 300 || !/^https:\/\//.test(url)) continue
    out.push({ title, source, url, time: Number.isFinite(when) ? new Date(when).toISOString() : null })
  }
  return out
}

export async function news({ ua, previous }) {
  const errors = [], items = [], now = Date.now()
  await Promise.all(FEEDS.map(async ([source, url]) => {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': ua, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(20000), redirect: 'follow' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const got = parseFeed(await res.text(), source)
        .filter((n) => n.time && now - Date.parse(n.time) < MAX_AGE_DAYS * 864e5 && Date.parse(n.time) < now + 36e5)
        .sort((a, b) => b.time.localeCompare(a.time)).slice(0, PER_FEED)
      if (!got.length) throw new Error('no recent items')
      items.push(...got)
    } catch (e) { errors.push(`news ${source}: ${e.message}`) }
  }))
  const seen = new Set()
  const list = items.sort((a, b) => b.time.localeCompare(a.time))
    .filter((n) => { const k = n.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); return !seen.has(k) && !seen.has(n.url) && seen.add(k) && seen.add(n.url) })
    .slice(0, TOTAL)
  if (!list.length) return { news: previous ? { ...previous, stale: true } : null, errors }
  return { news: { updated: new Date().toISOString(), sources: [...new Set(list.map((n) => n.source))], items: list }, errors }
}
