// Instagram slide templates: spec -> SVG string (1080 x 1350, 4:5).
// Design rules live in autopilot/DESIGN.md and BRAND.md. Black, white and grey only.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, extname, basename } from 'node:path'
import { chart } from '../charts/svg.mjs'

export const PHOTO_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'social', 'photos')
export const photoCredits = () => JSON.parse(readFileSync(join(PHOTO_DIR, 'credits.json'), 'utf8'))

export const W = 1080
export const H = 1350
const M = 72
const INK = '#0B0C0E'
const PAPER = '#F5F4F1'
const MUTED = '#8E9095'
const FACE = 'Plus Jakarta Sans'
const RULE = 'rgba(245,244,241,0.14)'

export const PILLARS = {
  'oil-gas': 'OIL & GAS',
  power: 'POWER',
  'ai-infra': 'AI INFRA',
  capital: 'CAPITAL',
  week: 'WEEK IN ENERGY',
}

// Text limits the validator enforces, so a slide never overflows.
export const LIMITS = {
  cover: { title: 90, dek: 160, kicker: 40 },
  headline: { title: 60, sub: 70 },
  number: { value: 10, unit: 14, label: 60, context: 140 },
  ranking: { title: 44, subtitle: 50, items: 5, value: 10, label: 22 },
  chart: { title: 80, subtitle: 70 },
  stats: { title: 70, items: 4, value: 9, label: 60 },
  text: { heading: 70, body: 360 },
  cta: { title: 70, line: 90 },
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// Average glyph width as a fraction of font size.
const WIDTH = { text: 0.54, caps: 0.68 }

export function wrap(text, size, maxWidth, maxLines, font = 'text') {
  const maxChars = Math.max(4, Math.floor(maxWidth / (size * WIDTH[font])))
  const words = String(text ?? '').split(/\s+/).filter(Boolean)
  const lines = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (next.length > maxChars && cur) { lines.push(cur); cur = w } else cur = next
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s:,.]*$/, '') + '…'
  }
  return lines
}

function textBlock(lines, { x, y, size, lh = 1.12, weight = 400, fill = PAPER, anchor = 'start', tracking = 0 }) {
  return lines.map((l, i) =>
    `<text x="${x}" y="${y + i * size * lh}" font-family="${FACE}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${tracking ? ` letter-spacing="${tracking}"` : ''}>${esc(l)}</text>`
  ).join('')
}

// Largest font size (<= max) at which `text` fits on one line of `width`.
function fitSize(text, max, width) {
  return Math.min(max, Math.floor(width / (String(text).length * 0.66)))
}

function mark(x, y, s) {
  const k = s / 100
  const pt = (pts) => pts.map(([a, b]) => `${(x + a * k).toFixed(1)},${(y + b * k).toFixed(1)}`).join(' ')
  return `<polygon points="${pt([[50, 4], [89.8, 27], [89.8, 73], [50, 96], [10.2, 73], [10.2, 27]])}" fill="none" stroke="${PAPER}" stroke-width="${6 * k}"/>` +
    `<polygon points="${pt([[50, 26], [70.8, 38], [70.8, 62], [50, 74], [29.2, 62], [29.2, 38]])}" fill="${PAPER}"/>`
}

function photoLayer(name) {
  if (!name) return ''
  const type = extname(name).toLowerCase() === '.png' ? 'png' : 'jpeg'
  const data = readFileSync(join(PHOTO_DIR, basename(name))).toString('base64')
  return `<defs><filter id="grey"><feColorMatrix type="saturate" values="0"/></filter>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stop-color="${INK}" stop-opacity="0"/><stop offset="0.8" stop-color="${INK}"/></linearGradient>
<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity="0.75"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient></defs>
<image x="0" y="0" width="${W}" height="1100" preserveAspectRatio="xMidYMid slice" filter="url(#grey)" href="data:image/${type};base64,${data}"/>
<rect width="${W}" height="1102" fill="url(#fade)"/><rect width="${W}" height="220" fill="url(#top)"/>`
}

function frame(spec, idx, total, inner) {
  const pillar = PILLARS[spec.pillar] || String(spec.pillar || '').toUpperCase()
  const counter = total > 1 ? `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}` : ''
  const { photo } = spec.slides[idx]
  const source = spec.slides[idx].source || spec.source || ''
  const credit = photo ? photoCredits()[basename(photo)]?.credit : ''
  const src = [source && `SOURCE: ${source}`, credit && `PHOTO: ${credit}`].filter(Boolean).join(' · ').toUpperCase()
  const srcLines = wrap(src, 19, 600, 2, 'caps')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${INK}"/>
${photoLayer(photo)}
<text x="${M}" y="${M + 22}" font-family="${FACE}" font-size="22" font-weight="500" fill="${PAPER}" letter-spacing="4.4">${esc(pillar)}</text>
<text x="${W - M}" y="${M + 22}" font-family="${FACE}" font-size="22" fill="${MUTED}" text-anchor="end" letter-spacing="2">${esc(counter)}</text>
<line x1="${M}" x2="${W - M}" y1="${M + 50}" y2="${M + 50}" stroke="${RULE}" stroke-width="2"/>
${inner}
<line x1="${M}" x2="${W - M}" y1="${H - M - 70}" y2="${H - M - 70}" stroke="${RULE}" stroke-width="2"/>
${mark(M, H - M - 44, 44)}
<text x="${M + 60}" y="${H - M - 14}" font-family="${FACE}" font-size="19" font-weight="500" fill="${PAPER}" letter-spacing="3.8">POLYGON DIGITAL</text>
${textBlock(srcLines, { x: W - M, y: H - M - 30 - (srcLines.length - 1) * 22, size: 19, lh: 1.3, fill: MUTED, anchor: 'end' })}
</svg>`
}

const TOP = M + 50 // first usable y below the header rule
const BOTTOM = H - M - 70 // last usable y above the footer rule
const CW = W - 2 * M

const SLIDES = {
  cover(s, spec, idx, total) {
    let y = TOP + 230
    let out = ''
    if (s.kicker) out += textBlock([s.kicker.toUpperCase()], { x: M, y, size: 24, fill: MUTED, tracking: 3 })
    y += 90
    const tl = wrap(s.title, 96, CW, 5)
    out += textBlock(tl, { x: M, y, size: 96, lh: 1.04, weight: 500 })
    y += tl.length * 96 * 1.04 + 50
    if (s.stat) {
      out += textBlock([s.stat.value], { x: M, y: y + 120, size: fitSize(s.stat.value, 170, CW), fill: PAPER, weight: 500 })
      out += textBlock(wrap(s.stat.label.toUpperCase(), 24, CW, 2, 'caps'), { x: M, y: y + 180, size: 24, lh: 1.4, fill: MUTED, tracking: 1 })
      y += 270
    }
    if (s.dek) out += textBlock(wrap(s.dek, 38, CW, 4), { x: M, y: y + 30, size: 38, lh: 1.35, fill: '#B9BAB8' })
    if (total > 1) {
      out += `<text x="${W - M - 70}" y="${BOTTOM - 36}" font-family="${FACE}" font-size="22" fill="${PAPER}" text-anchor="end" letter-spacing="3">SWIPE</text>`
      out += `<path d="M${W - M - 52} ${BOTTOM - 44}h48m-14 -12l14 12l-14 12" fill="none" stroke="${PAPER}" stroke-width="2.5"/>`
    }
    return out
  },

  // Headline: the daily post. Sits at the bottom so a photo has room above.
  headline(s) {
    const tl = wrap(s.title, 92, CW, 4)
    const sl = s.sub ? wrap(s.sub, 34, CW, 2) : []
    const y = BOTTOM - 60 - sl.length * 48 - (tl.length - 1) * 92 * 1.14
    let out = textBlock(tl, { x: M, y, size: 92, lh: 1.14, weight: 500 })
    out += textBlock(sl, { x: M, y: y + (tl.length - 1) * 92 * 1.14 + 78, size: 34, lh: 1.4, fill: '#B9BAB8' })
    return out
  },

  // Big number: one figure, its unit on the next line, one line of meaning.
  number(s) {
    const size = fitSize(s.value, 320, CW)
    let y = TOP + 140 + size * 0.8
    let out = textBlock([s.value], { x: M, y, size, weight: 500 })
    if (s.unit) { y += 170; out += textBlock([s.unit], { x: M, y, size: fitSize(s.unit, 150, CW), weight: 500 }) }
    y += 100
    if (s.label) {
      const ll = wrap(s.label, 48, CW, 3)
      out += textBlock(ll, { x: M, y, size: 48, lh: 1.35 })
      y += ll.length * 65 + 40
    }
    if (s.context) out += textBlock(wrap(s.context, 34, CW, 4), { x: M, y, size: 34, lh: 1.4, fill: '#B9BAB8' })
    return out
  },

  // Ranking: a short list people save and send.
  ranking(s) {
    let y = TOP + 120
    const tl = wrap(s.title, 72, CW, 2)
    let out = textBlock(tl, { x: M, y, size: 72, lh: 1.14, weight: 500 })
    y += (tl.length - 1) * 72 * 1.14 + 62
    if (s.subtitle) out += textBlock([s.subtitle], { x: M, y, size: 30, fill: MUTED })
    y += 50
    const items = s.items.slice(0, 5)
    const rowH = Math.min(180, (BOTTOM - 30 - y) / items.length)
    items.forEach((it, i) => {
      const top = y + i * rowH
      out += `<line x1="${M}" x2="${W - M}" y1="${top}" y2="${top}" stroke="${PAPER}" stroke-opacity="0.25" stroke-width="2"/>`
      out += textBlock([it.label], { x: M, y: top + rowH / 2 + 16, size: 44 })
      out += textBlock([it.value], { x: W - M, y: top + rowH / 2 + 22, size: 64, weight: 500, anchor: 'end' })
    })
    return out
  },

  chart(s) {
    let y = TOP + 100
    const tl = wrap(s.title, 56, CW, 3)
    let out = textBlock(tl, { x: M, y, size: 56, lh: 1.1, weight: 500 })
    y += (tl.length - 1) * 56 * 1.1 + 52
    if (s.subtitle) out += textBlock([s.subtitle.toUpperCase()], { x: M, y, size: 21, fill: MUTED, tracking: 2 })
    y += 50
    const ch = BOTTOM - 50 - y
    const svg = chart({ ...s.chart, theme: 'ink', width: CW, height: ch, scale: 2.5, labelWidth: s.chart.labelWidth ?? 300 })
    out += `<g transform="translate(${M},${y})">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`
    return out
  },

  stats(s) {
    let y = TOP + 100
    const tl = wrap(s.title, 54, CW, 2)
    let out = textBlock(tl, { x: M, y, size: 54, lh: 1.1, weight: 500 })
    y += tl.length * 54 * 1.1 + 40
    const items = s.items.slice(0, 4)
    const cellH = (BOTTOM - 40 - y) / Math.ceil(items.length / 2)
    items.forEach((it, i) => {
      const cx = M + (i % 2) * (CW / 2 + 12)
      const cy = y + Math.floor(i / 2) * cellH
      out += `<line x1="${cx}" x2="${cx + CW / 2 - 24}" y1="${cy}" y2="${cy}" stroke="${PAPER}" stroke-opacity="0.5" stroke-width="2"/>`
      out += textBlock([it.value], { x: cx, y: cy + 110, size: fitSize(it.value, 128, CW / 2 - 40), fill: i === (s.highlight ?? 0) ? PAPER : MUTED, weight: 500 })
      out += textBlock(wrap(it.label, 30, CW / 2 - 50, 3), { x: cx, y: cy + 200, size: 30, lh: 1.3, fill: '#B9BAB8' })
    })
    return out
  },

  text(s) {
    let y = TOP + 180
    const hl = wrap(s.heading, 76, CW, 3)
    let out = textBlock(hl, { x: M, y, size: 76, lh: 1.06, weight: 500 })
    y += hl.length * 76 * 1.06 + 60
    out += `<rect x="${M}" y="${y - 30}" width="60" height="6" fill="${PAPER}"/>`
    out += textBlock(wrap(s.body, 44, CW, 12), { x: M, y: y + 50, size: 44, lh: 1.4, fill: '#C9CAC8' })
    return out
  },

  cta(s, spec) {
    let out = mark(W / 2 - 90, TOP + 200, 180)
    out += textBlock(wrap(s.title, 60, CW, 2), { x: W / 2, y: TOP + 520, size: 60, weight: 500, anchor: 'middle' })
    out += textBlock(wrap(s.line, 30, CW, 3), { x: W / 2, y: TOP + 640, size: 30, lh: 1.4, anchor: 'middle', fill: '#B9BAB8' })
    out += textBlock([s.handle || spec.handle || ''], { x: W / 2, y: TOP + 820, size: 30, anchor: 'middle', fill: MUTED, tracking: 2 })
    return out
  },
}

export function renderSlide(spec, idx) {
  const s = spec.slides[idx]
  const fn = SLIDES[s.type]
  if (!fn) throw new Error(`Unknown slide type "${s.type}" in ${spec.id}`)
  return frame(spec, idx, spec.slides.length, fn(s, spec, idx, spec.slides.length))
}
