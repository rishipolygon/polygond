// TEMPORARY: which official open-data sources for WCS and Alberta gas answer the data job? Removed before merge.
const UA = 'PolygonDigitalData/1.0 (+https://polygond.com/dashboard)'
async function t(url, n = 400) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) })
    const body = await r.text()
    console.log(`${r.status} ${body.length}B ${url}\n  ${body.slice(0, n).replace(/\s+/g, ' ')}\n`)
    return r.ok ? body : null
  } catch (e) { console.log(`ERR ${e.message} ${url}\n`) }
}
// Alberta open-data catalogue (CKAN API, built for programmatic use)
for (const q of ['WCS', 'oil prices', 'natural gas price', 'Alberta reference price', 'economic dashboard']) {
  const b = await t(`https://open.alberta.ca/api/3/action/package_search?q=${encodeURIComponent(q)}&rows=8`, 0)
  if (b) { try { for (const p of JSON.parse(b).result.results) console.log(`  - ${p.name} | ${p.title} | ${(p.resources || []).map((x) => x.format + ' ' + x.url).slice(0, 3).join(' ; ')}`) } catch (e) { console.log('  parse', e.message) } }
}
// Statistics Canada WDS: search the cube list for natural gas / crude prices
const cubes = await t('https://www150.statcan.gc.ca/t1/wds/rest/getAllCubesListLite', 0)
if (cubes) { try { for (const c of JSON.parse(cubes).filter((c) => /natural gas|crude oil|heavy oil/i.test(c.cubeTitleEn)).slice(0, 15)) console.log(`  - ${c.productId} | ${c.cubeTitleEn} | ${c.cubeEndDate} | ${c.frequencyCode}`) } catch (e) { console.log('  parse', e.message) } }
// Canada Energy Regulator open data
await t('https://www.cer-rec.gc.ca/open/imports-exports/crude-oil-exports-by-type-monthly.csv', 300)
// Alberta economic dashboard API itself, our normal identity (to log the status only)
await t('https://api.economicdata.alberta.ca/data?table=OilPrices&Type=WCS', 200)
