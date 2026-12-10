// Checks the Energy TLDR decks in src/tldr. Run by `npm run check`.
//
//   node scripts/tldr/check.mjs                                    structure and house style, every deck
//   node scripts/tldr/check.mjs --input brief_input.json --deck daily-2026-12-10
//        also: every figure in that deck must appear in the input file
//
// A brief may only quote numbers that are in brief_input.json, so a figure the model made up
// or mis-copied fails here and is never published.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : null }
const problems = []
const KINDS = new Set(['cover', 'text', 'stat', 'bars', 'curve', 'formula', 'flow', 'quiz', 'links', 'end'])
const SIZE = { daily: [6, 9], weekly: [7, 11], lesson: [6, 10] }
const BANNED = [/—/, new RegExp('con' + 'tango', 'i'), /\b(you should (buy|sell)|we recommend|buy now|sell now|guaranteed|price target)\b/i, /\bnetback calculator\b/i]

const decks = []
for (const dir of ['daily', 'weekly', 'lessons']) {
  const p = join(root, 'src', 'tldr', dir)
  if (!existsSync(p)) continue
  for (const f of readdirSync(p).filter((x) => x.endsWith('.json'))) {
    let d
    try { d = JSON.parse(readFileSync(join(p, f), 'utf8')) } catch (e) { problems.push(`${dir}/${f}: not valid JSON (${e.message})`); continue }
    decks.push({ file: `${dir}/${f}`, dir, name: f.replace(/\.json$/, ''), d })
  }
}

const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach((x) => strings(x, out)); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== 'url' && strings(x, out)); return out }

for (const { file, dir, name, d } of decks) {
  const bad = (m) => problems.push(`${file}: ${m}`)
  const kind = dir === 'lessons' ? 'lesson' : dir
  if (d.kind !== kind) bad(`kind must be "${kind}"`)
  if (d.id !== (kind === 'lesson' ? name : `${kind}-${name}`)) bad(`id must be "${kind === 'lesson' ? name : `${kind}-${name}`}"`)
  if (kind !== 'lesson' && (!/^\d{4}-\d\d-\d\d$/.test(name) || d.date !== name)) bad('file name and date must be the same YYYY-MM-DD')
  for (const k of ['title', 'summary']) if (!d[k] || typeof d[k] !== 'string') bad(`missing ${k}`)
  if ((d.title || '').length > 80) bad('title is over 80 characters')
  if ((d.summary || '').length > 170) bad('summary is over 170 characters')
  const cards = Array.isArray(d.cards) ? d.cards : []
  const [lo, hi] = SIZE[kind]
  if (cards.length < lo || cards.length > hi) bad(`${cards.length} cards; a ${kind} deck has ${lo} to ${hi}`)
  if (cards[0]?.kind !== 'cover') bad('the first card must be a cover')
  if (cards.at(-1)?.kind !== 'end') bad('the last card must be an end card')
  cards.forEach((c, i) => {
    const at = `card ${i + 1} (${c.kind})`
    if (!KINDS.has(c.kind)) return bad(`${at}: unknown kind`)
    if (c.kind !== 'quiz' && !c.title) bad(`${at}: missing title`)
    if ((c.title || '').length > 90) bad(`${at}: title is over 90 characters`)
    if ((c.q || '').length > 170) bad(`${at}: question is over 170 characters`)
    if ((c.body || '').length > 260) bad(`${at}: body is over 260 characters; one idea per card`)
    if (c.points && (c.kind !== 'curve') && (!Array.isArray(c.points) || c.points.length > 4)) bad(`${at}: at most 4 points`)
    if (c.kind === 'stat' && (c.value == null || String(c.value).length > 12)) bad(`${at}: needs a short value`)
    if (c.kind === 'stat' && c.tone && !['up', 'dn', 'fl'].includes(c.tone)) bad(`${at}: tone is up, dn or fl`)
    if ((c.kind === 'bars' || c.rows) && !(Array.isArray(c.rows) && c.rows.length >= 2 && c.rows.length <= 6 && c.rows.every((r) => r.label && typeof r.value === 'number'))) bad(`${at}: rows need 2 to 6 entries with a label and a numeric value`)
    if (c.kind === 'curve' && !(Array.isArray(c.points) && c.points.length >= 3 && c.points.length <= 13 && c.points.every((p) => p.label && typeof p.value === 'number'))) bad(`${at}: points need 3 to 13 entries with a label and a numeric value`)
    if (c.kind === 'formula' && !(Array.isArray(c.lines) && c.lines.length && c.lines.length <= 4)) bad(`${at}: 1 to 4 lines`)
    if (c.kind === 'flow' && !(Array.isArray(c.steps) && c.steps.length >= 2 && c.steps.length <= 5 && c.steps.every((s) => s.label))) bad(`${at}: 2 to 5 steps with a label`)
    if (c.kind === 'quiz' && !(c.q && Array.isArray(c.options) && c.options.length >= 2 && c.options.length <= 4 && Number.isInteger(c.answer) && c.options[c.answer] && c.why)) bad(`${at}: needs q, 2 to 4 options, answer (index) and why`)
    if (c.kind === 'links' && !(Array.isArray(c.items) && c.items.length && c.items.length <= 5 && c.items.every((x) => x.title && x.source && /^https:\/\//.test(x.url || '')))) bad(`${at}: 1 to 5 items with title, source and an https url`)
    if (c.next && !decks.some((x) => x.d.id === c.next)) bad(`${at}: next "${c.next}" is not a deck`)
  })
  for (const t of strings(d)) for (const re of BANNED) if (re.test(t)) bad(`house style: "${t.slice(0, 60)}" matches ${re}`)
}

// —— every figure in a brief must be in the input file ——
const inputPath = arg('--input'), deckId = arg('--deck')
if (inputPath) {
  const target = decks.find((x) => x.d.id === deckId)
  if (!target) problems.push(`--deck ${deckId}: no such deck`)
  else {
    const input = JSON.parse(readFileSync(inputPath, 'utf8'))
    const known = []
    const walk = (v) => { if (typeof v === 'number' && Number.isFinite(v)) known.push(v); else if (typeof v === 'string') for (const m of v.matchAll(/\d[\d,]*\.?\d*/g)) known.push(+m[0].replace(/,/g, '')); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
    walk(input)
    const ok = (v, dec) => { const f = 10 ** dec, t = Math.round(Math.abs(v) * f); return known.some((k) => Math.abs(Math.round(Math.abs(k) * f) - t) === 0) }
    const check = (text, where) => {
      // dates and contract labels are not market figures
      const clean = String(text).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? ?'?\d{1,4}(, ?\d{4})?/g, ' ').replace(/\b(M|Q)\d{1,2}\b/g, ' ').replace(/\b(1|2)-sigma\b|\b3-2-1\b|\b\d{1,2}(:\d\d)? ?(am|pm)\b/gi, ' ')
      for (const m of clean.matchAll(/\d[\d,]*\.?\d*/g)) {
        const raw = m[0].replace(/,/g, ''), v = +raw, dec = (raw.split('.')[1] || '').length
        if (dec === 0 && (v <= 31 || (v >= 2020 && v <= 2040))) continue // counts, days, years
        if (!ok(v, dec)) problems.push(`${target.file}: ${where}: the figure ${m[0]} is not in ${inputPath}`)
      }
    }
    target.d.cards.forEach((c, i) => {
      const where = `card ${i + 1} (${c.kind})`
      for (const t of strings({ ...c, items: undefined, rows: undefined, points: c.kind === 'curve' ? undefined : c.points })) check(t, where)
      for (const r of c.rows || []) { check(r.label, where); if (!ok(r.value, (String(r.value).split('.')[1] || '').length)) problems.push(`${target.file}: ${where}: the bar value ${r.value} is not in ${inputPath}`) }
      if (c.kind === 'curve') for (const p of c.points) if (!ok(p.value, (String(p.value).split('.')[1] || '').length)) problems.push(`${target.file}: ${where}: the curve value ${p.value} is not in ${inputPath}`)
      const urls = new Set((input.news || []).map((n) => n.url))
      for (const x of c.items || []) if (x.url && !urls.has(x.url)) problems.push(`${target.file}: ${where}: the link ${x.url} is not one of the input headlines`)
    })
    check(target.d.title, 'title'); check(target.d.summary, 'summary')
  }
}

if (problems.length) { console.error(`Energy TLDR check failed:\n  ${problems.join('\n  ')}`); process.exit(1) }
console.log(`Energy TLDR check passed: ${decks.length} decks${inputPath ? `, figures of ${deckId} checked against the input` : ''}`)
