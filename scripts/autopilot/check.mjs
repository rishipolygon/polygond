// Quality gate. Every automated run must pass `npm run check` before it commits.
// Rules: autopilot/EDITORIAL.md section 5. Exits 1 with a list of problems.

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { LIMITS, PHOTO_DIR, photoCredits } from '../ig/templates.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const config = JSON.parse(readFileSync(join(root, 'autopilot', 'config.json'), 'utf8'))
const STRICT_FROM = config.strict_checks_from
const PILLARS = new Set(config.pillars)
const today = new Date().toLocaleDateString('en-CA', { timeZone: config.timezone })
const problems = []
const bad = (file, msg) => problems.push(`${file}: ${msg}`)
const EM = /—/

function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  const meta = {}
  if (m) for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i > -1) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["'](.*)["']$/, '$1')
  }
  return { meta, body: m ? text.slice(m[0].length) : text }
}

const list = (dir, ext) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(ext)) : [])

// Research notes
const notesByDate = {}
for (const f of list('src/posts', '.md')) {
  const file = `src/posts/${f}`
  const { meta, body } = frontmatter(readFileSync(join(root, file), 'utf8'))
  for (const k of ['title', 'date', 'summary', 'tags']) if (!meta[k]) bad(file, `missing frontmatter "${k}"`)
  if (meta.date > today) bad(file, `date ${meta.date} is in the future`)
  if (!meta.date || meta.date < STRICT_FROM) continue // v1 posts are grandfathered
  // More notes on a date than config.notes_per_day means a run repeated.
  notesByDate[meta.date] = (notesByDate[meta.date] || 0) + 1
  const perDay = config.notes_per_day || 1
  if (notesByDate[meta.date] > perDay) bad(file, `more than ${perDay} notes dated ${meta.date}`)
  if (EM.test(body) || EM.test(meta.title + meta.summary)) bad(file, 'contains an em dash')
  if (!PILLARS.has(meta.pillar)) bad(file, `pillar must be one of ${[...PILLARS].join(', ')}`)
  const figs = (body.match(/<figure class="fig/g) || []).length + (body.match(/\[\[chart:/g) || []).length
  if (figs < 2) bad(file, `needs at least 2 charts, found ${figs}`)
  const sources = new Set([...body.matchAll(/<li id="fn(\d+)"/g)].map((m) => m[1]))
  const cited = new Set([...body.matchAll(/href="#fn(\d+)"/g)].map((m) => m[1]))
  if (sources.size < 5) bad(file, `needs at least 5 sources, found ${sources.size}`)
  // Stat row: 2 to 4 filled stats. The row sizes its columns to the count, so never pad it.
  for (const band of body.matchAll(/<div class="stat-band">([\s\S]*?)\n<\/div>/g)) {
    const stats = band[1].match(/<div class="stat">/g) || []
    if (stats.length < 2 || stats.length > 4) bad(file, `stat-band has ${stats.length} stats, use 2 to 4`)
    if (/<span class="stat-v">\s*<\/span>/.test(band[1])) bad(file, 'stat-band has an empty stat, remove it instead of padding')
  }
  for (const c of cited) if (!sources.has(c)) bad(file, `cites [${c}] but has no source ${c}`)
  for (const s of sources) if (!cited.has(s)) bad(file, `source ${s} is never cited`)
  if (!/not investment advice|not investment, financial/i.test(body)) bad(file, 'missing the disclaimer line')
  if (!/what would change our view/i.test(body)) bad(file, 'missing "What would change our view" section')
}


// Instagram specs
const KINDS = new Set(['trend', 'note', 'evergreen', 'week'])
for (const dir of ['social/queue', 'social/examples']) for (const f of list(dir, '.json')) {
  const file = `${dir}/${f}`
  let spec
  try { spec = JSON.parse(readFileSync(join(root, file), 'utf8')) } catch (e) { bad(file, `invalid JSON: ${e.message}`); continue }
  for (const k of ['id', 'publish_at', 'pillar', 'caption', 'slides']) if (!spec[k]) bad(file, `missing "${k}"`)
  if (spec.id && dir === 'social/queue' && f !== `${spec.id}.json`) bad(file, `filename must be ${spec.id}.json`)
  if (Number.isNaN(Date.parse(spec.publish_at))) bad(file, 'publish_at is not a valid date')
  if (EM.test(JSON.stringify(spec))) bad(file, 'contains an em dash')
  const lines = Array.isArray(spec.caption) ? spec.caption : [spec.caption]
  if (lines.length !== 4) bad(file, `caption must be exactly 4 lines, found ${lines.length}`)
  if ((spec.hashtags || []).length < 3 || (spec.hashtags || []).length > 5) bad(file, 'use 3 to 5 hashtags')
  // Specs from this date must say what they are, so trend posts can be held for approval.
  if (dir === 'social/queue' && spec.id >= '2026-12-06' && !KINDS.has(spec.kind)) bad(file, `kind must be one of ${[...KINDS].join(', ')}`)
  const n = spec.slides?.length || 0
  if (n < 1 || n > 10) bad(file, `Instagram allows 1 to 10 slides, found ${n}`)
  ;(spec.slides || []).forEach((s, i) => {
    const lim = LIMITS[s.type]
    if (!lim) return bad(file, `slide ${i + 1}: unknown type "${s.type}"`)
    for (const [k, max] of Object.entries(lim)) {
      if (k === 'items') { if ((s.items || []).length > max) bad(file, `slide ${i + 1}: at most ${max} items`); continue }
      if (s[k] && String(s[k]).length > max) bad(file, `slide ${i + 1}: ${k} is ${String(s[k]).length} chars, limit ${max}`)
    }
    if (s.photo) {
      const name = String(s.photo).split('/').pop()
      if (!/\.(jpe?g|png)$/i.test(name) || !existsSync(join(PHOTO_DIR, name))) bad(file, `slide ${i + 1}: photo "${name}" is not a jpg or png in social/photos`)
      else if (!photoCredits()[name]?.credit || !photoCredits()[name]?.licence) bad(file, `slide ${i + 1}: photo "${name}" needs credit and licence in social/photos/credits.json`)
    }
    if ((s.type === 'stats' || s.type === 'ranking') && !s.items?.length) bad(file, `slide ${i + 1}: needs items`)
    if (s.type === 'stats' || s.type === 'ranking') for (const it of s.items || []) {
      if (String(it.value).length > lim.value) bad(file, `slide ${i + 1}: stat value "${it.value}" too long`)
      if (String(it.label).length > lim.label) bad(file, `slide ${i + 1}: stat label too long`)
    }
    if (s.type === 'chart' && !s.chart?.type) bad(file, `slide ${i + 1}: chart slide needs chart.type`)
  })
}

// Deal log (research/deals.md): one JSON object per line, append-only.
if (existsSync(join(root, 'research', 'deals.jsonl'))) {
  const file = 'research/deals.jsonl'
  const SEGMENTS = new Set(['upstream', 'midstream', 'power'])
  const STATUSES = new Set(['announced', 'closed', 'amended', 'terminated'])
  const num = (v) => v === null || v === undefined || (typeof v === 'number' && Number.isFinite(v))
  readFileSync(join(root, file), 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return
    const at = `${file} line ${i + 1}`
    let d
    try { d = JSON.parse(line) } catch (e) { return bad(at, `invalid JSON: ${e.message}`) }
    if (EM.test(line)) bad(at, 'contains an em dash')
    for (const k of ['id', 'announced', 'status', 'segment', 'buyer', 'asset', 'play', 'country', 'currency', 'source_url']) if (!d[k]) bad(at, `missing "${k}"`)
    if (d.announced && !/^\d{4}-\d{2}-\d{2}$/.test(d.announced)) bad(at, 'announced must be YYYY-MM-DD')
    if (d.announced > today) bad(at, `announced ${d.announced} is in the future`)
    if (d.status && !STATUSES.has(d.status)) bad(at, `status must be one of ${[...STATUSES].join(', ')}`)
    if (d.segment && !SEGMENTS.has(d.segment)) bad(at, `segment must be one of ${[...SEGMENTS].join(', ')}`)
    if (d.country && !['CA', 'US'].includes(d.country)) bad(at, 'country must be CA or US')
    if (d.currency && !['CAD', 'USD'].includes(d.currency)) bad(at, 'currency must be CAD or USD')
    if (d.source_url && !/^https:\/\//.test(d.source_url)) bad(at, 'source_url must be an https link')
    for (const k of ['price_mm', 'debt_assumed_mm', 'ev_mm', 'boed', 'liquids_pct', 'reserves_2p_mmboe', 'per_flowing_boe', 'per_boe_2p']) if (!num(d[k])) bad(at, `"${k}" must be a number or null`)
    if (d.liquids_pct != null && (d.liquids_pct < 0 || d.liquids_pct > 100)) bad(at, 'liquids_pct must be 0 to 100')
    // The metrics are ours: they must match the inputs within 1%.
    const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.01 + 0.01
    if (d.ev_mm && d.boed && d.per_flowing_boe != null && !near(d.per_flowing_boe, (d.ev_mm * 1e6) / d.boed)) bad(at, 'per_flowing_boe does not equal ev_mm * 1e6 / boed')
    if (d.ev_mm && d.reserves_2p_mmboe && d.per_boe_2p != null && !near(d.per_boe_2p, d.ev_mm / d.reserves_2p_mmboe)) bad(at, 'per_boe_2p does not equal ev_mm / reserves_2p_mmboe')
  })
}

if (problems.length) {
  console.error(`check failed, ${problems.length} problem(s):\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log('check passed')
