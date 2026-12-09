// TEMPORARY: format of Alberta's open-data Energy Prices CSV. Removed before merge.
const UA = 'PolygonDigitalData/1.0 (+https://polygond.com/dashboard)'
const r = await fetch('https://open.alberta.ca/dataset/6dc97b50-5bbb-482d-8dd5-c9b23cd770dc/resource/05caae97-5ccb-43d5-8c31-a59ec86df2f2/download/energyprices.csv', { headers: { 'User-Agent': UA } })
const t = await r.text()
const lines = t.split(/\r?\n/)
console.log(r.status, t.length, lines.length)
console.log(lines.slice(0, 12).join('\n'))
console.log('...')
console.log(lines.slice(-8).join('\n'))
const p = await fetch('https://open.alberta.ca/api/3/action/package_show?id=energy-prices', { headers: { 'User-Agent': UA } })
const j = await p.json()
console.log('modified', j.result?.metadata_modified, (j.result?.resources || []).map((x) => `${x.format} ${x.last_modified}`).join(' | '))
