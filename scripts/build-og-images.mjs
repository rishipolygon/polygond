// Generates the social-share (Open Graph) preview images — one 1200x630 PNG per
// blog post plus a default card — into public/og/. These are the images LinkedIn,
// X, Slack, etc. show when a link is pasted. Run locally with `npm run og`; the
// PNGs are committed so CI needs no image tooling.
//
// The cards reuse each post's on-page cover motif, baked to a light-theme raster
// with the real Sora / IBM Plex Mono type (LinkedIn can't render inline SVG).

import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { markSvg } from '../src/lib/mark.js'
import { cardPhoto, coverImage } from './photos/card-photo.mjs'
import { mkdirSync } from 'node:fs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const fontDir = join(__dirname, 'og-assets', 'fonts')
const postsDir = join(root, 'src', 'posts')
const outDir = join(root, 'public', 'og')

const INK = '#0B0C0E'
const PAPER = '#F5F4F1'
const MUTED = '#6f6e69'
const W = 1200
const H = 630

// ——— frontmatter (mirrors src/lib/posts.js) ———
function parseFrontmatter(text) {
  const meta = {}
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const idx = line.indexOf(':')
      if (idx === -1) continue
      let value = line.slice(idx + 1).trim().replace(/^["'](.*)["']$/, '$1')
      meta[line.slice(0, idx).trim()] = value
    }
  }
  return meta
}

function loadPosts() {
  return readdirSync(postsDir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const meta = parseFrontmatter(readFileSync(join(postsDir, f), 'utf8'))
      return {
        slug: f.replace(/\.md$/, ''),
        title: meta.title || f,
        tags: meta.tags ? meta.tags.split(',').map((t) => t.trim()) : [],
        pillar: meta.pillar || '',
        date: meta.date || '',
      }
    })
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// greedy word-wrap tuned to Sora's average advance at the given size
function wrapTitle(title, size, maxWidth, maxLines) {
  const perChar = size * 0.54
  const maxChars = Math.floor(maxWidth / perChar)
  const words = title.split(/\s+/)
  const lines = []
  let cur = ''
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w
    if (next.length > maxChars && cur) {
      lines.push(cur)
      cur = w
    } else {
      cur = next
    }
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s—:,.]*$/, '') + '…'
  }
  return lines
}

// ——— the Polygon Digital Ridge mark (geometry from src/lib/mark.js) ———
function hexMark(cx, cy, s) {
  // s = radius in the 100-unit master; scale points
  const sc = s / 50
  return markSvg(INK, (px, py) => [cx + (px - 50) * sc, cy + (py - 50) * sc])
}

// ——— per-post art motifs, fitted to the plate at (700,158) size 436x314 ———
const PLATE = { x: 700, y: 158, w: 436, h: 314 }

function artTokenEconomy() {
  const base = 430
  const bars = [
    { h: 250, o: 0.9 },
    { h: 96, o: 0.75 },
    { h: 40, o: 0.6 },
    { h: 18, o: 0.48 },
    { h: 9, o: 0.38 },
  ]
  const bw = 46
  const gap = 24
  const x0 = 730
  let s = ''
  ;[210, 290, 370].forEach((y) => {
    s += `<line x1="726" y1="${y}" x2="1110" y2="${y}" stroke="${INK}" stroke-opacity="0.1"/>`
  })
  bars.forEach((b, i) => {
    s += `<rect x="${x0 + i * (bw + gap)}" y="${base - b.h}" width="${bw}" height="${b.h}" fill="${INK}" fill-opacity="${b.o}"/>`
  })
  s += `<polyline points="726,426 800,414 874,382 948,318 1022,236 1096,180" fill="none" stroke="${INK}" stroke-opacity="0.5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 8"/>`
  s += `<circle cx="1096" cy="180" r="5" fill="${INK}"/>`
  return s
}

function artMeasuringStick() {
  const ax = 726, ay = 440, bx = 1104, by = 196
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy)
  const nx = -dy / len, ny = dx / len
  let ticks = ''
  const N = 12
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const x = ax + dx * t, y = ay + dy * t
    const long = i % 4 === 0
    const l = long ? 20 : 11
    ticks += `<line x1="${x}" y1="${y}" x2="${x + nx * l}" y2="${y + ny * l}" stroke="${INK}" stroke-opacity="${long ? 0.85 : 0.5}" stroke-width="${long ? 2 : 1.4}"/>`
  }
  return `
    <polyline points="726,210 820,258 914,306 1008,352 1096,438" fill="none" stroke="${INK}" stroke-opacity="0.38" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="1096" cy="438" r="6" fill="${INK}" fill-opacity="0.38"/>
    <line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${INK}" stroke-opacity="0.9" stroke-width="2.6"/>
    ${ticks}
    <text x="${bx + 20}" y="${by + 4}" font-family="Sora" font-size="40" fill="${INK}">$</text>`
}

function artGigawatt() {
  const apexX = 918, apexY = 176, baseY = 452
  return `
    <g fill="${INK}">
      <rect x="712" y="238" width="96" height="20" fill-opacity="0.16"/>
      <rect x="712" y="288" width="96" height="20" fill-opacity="0.16"/>
      <rect x="712" y="338" width="150" height="20" fill-opacity="0.2"/>
    </g>
    <g stroke="${INK}" stroke-opacity="0.3" fill="none" stroke-width="1.4">
      <path d="M712,248 Q820,240 862,282"/>
      <path d="M712,298 Q828,300 862,318"/>
      <path d="M712,348 Q810,372 884,352"/>
    </g>
    <g stroke="${INK}" stroke-opacity="0.85" stroke-width="2.2" fill="none" stroke-linejoin="round">
      <path d="M848,${baseY} L${apexX},${apexY}"/>
      <path d="M988,${baseY} L${apexX},${apexY}"/>
      <line x1="862" y1="398" x2="974" y2="398"/>
      <line x1="878" y1="330" x2="958" y2="330"/>
      <line x1="892" y1="278" x2="944" y2="278"/>
      <path d="M848,${baseY} L${apexX},398 L988,${baseY}" stroke-opacity="0.5"/>
      <path d="M862,398 L${apexX},330 L974,398" stroke-opacity="0.5"/>
      <path d="M878,330 L${apexX},278 L958,330" stroke-opacity="0.5"/>
      <line x1="832" y1="282" x2="1004" y2="282"/>
      <line x1="848" y1="330" x2="988" y2="330"/>
    </g>
    <g fill="${INK}">
      <circle cx="832" cy="296" r="3.4"/>
      <circle cx="1004" cy="296" r="3.4"/>
      <circle cx="${apexX}" cy="${apexY}" r="4"/>
    </g>
    <line x1="712" y1="${baseY}" x2="1124" y2="${baseY}" stroke="${INK}" stroke-opacity="0.28" stroke-width="1.5"/>`
}

// ——— DeepSeek card: composite the OFFICIAL logo the user supplies ———
// Drop the real brand asset at scripts/og-assets/deepseek-logo.png (transparent
// PNG preferred) or .svg. We only embed a file that exists on disk — we never
// trace or recreate the trademarked mark. If it's absent, the card falls back
// to the default motif so the build never breaks.
const assetDir = join(__dirname, 'og-assets')
const DEEPSEEK_BLUE = '#4D6BFE'

// Composite the OFFICIAL DeepSeek mark from scripts/og-assets/deepseek-logo.svg
// (a single-path 24×24 brand glyph). We extract its vector path and draw it
// NATIVELY into the card so resvg renders it crisply — no raster embedding.
// If the asset is missing we fall back to the default motif so the build holds.
function artDeepseek() {
  const svgPath = join(assetDir, 'deepseek-logo.svg')
  if (!existsSync(svgPath)) {
    console.warn('  ! no deepseek-logo.svg in scripts/og-assets — using default motif')
    return artDefault()
  }
  const d = (/\sd="([^"]+)"/.exec(readFileSync(svgPath, 'utf8')) || [])[1]
  if (!d) {
    console.warn('  ! deepseek-logo.svg has no <path d> — using default motif')
    return artDefault()
  }
  const cx = PLATE.x + PLATE.w / 2
  const cy = PLATE.y + PLATE.h / 2
  const size = Math.min(PLATE.w, PLATE.h) - 96 // contain within the plate
  const scale = size / 24 // brand glyph is a 24-unit square
  const tx = cx - (24 * scale) / 2
  const ty = cy - (24 * scale) / 2
  return `<g transform="translate(${tx} ${ty}) scale(${scale})"><path d="${d}" fill="${DEEPSEEK_BLUE}"/></g>`
}

// Composite the OFFICIAL Moonshot AI mark from scripts/og-assets/moonshot-logo.svg
// (a single-path 24×24 brand glyph). The mark is monochrome, so we render it in
// ink natively into the card. Falls back to the default motif if the asset is
// missing so the build never breaks.
function artMoonshot() {
  const svgPath = join(assetDir, 'moonshot-logo.svg')
  if (!existsSync(svgPath)) {
    console.warn('  ! no moonshot-logo.svg in scripts/og-assets — using default motif')
    return artDefault()
  }
  const d = (/\sd="([^"]+)"/.exec(readFileSync(svgPath, 'utf8')) || [])[1]
  if (!d) {
    console.warn('  ! moonshot-logo.svg has no <path d> — using default motif')
    return artDefault()
  }
  const cx = PLATE.x + PLATE.w / 2
  const cy = PLATE.y + PLATE.h / 2
  const size = Math.min(PLATE.w, PLATE.h) - 116 // contain within the plate
  const scale = size / 24 // brand glyph is a 24-unit square
  const tx = cx - (24 * scale) / 2
  const ty = cy - (24 * scale) / 2
  return `<g transform="translate(${tx} ${ty}) scale(${scale})"><path d="${d}" fill="${INK}"/></g>`
}

// The barrel of intelligence: the price ladder collapsing into an open barrel.
function artBarrel() {
  const base = 440
  const bars = [
    { h: 230, o: 0.9 },
    { h: 108, o: 0.72 },
    { h: 24, o: 0.56 },
    { h: 13, o: 0.46 },
    { h: 8, o: 0.38 },
  ]
  const bw = 30
  const gap = 14
  const x0 = 726
  let s = ''
  ;[230, 335, 440].forEach((y) => {
    s += `<line x1="722" y1="${y}" x2="1124" y2="${y}" stroke="${INK}" stroke-opacity="0.1"/>`
  })
  bars.forEach((b, i) => {
    s += `<rect x="${x0 + i * (bw + gap)}" y="${base - b.h}" width="${bw}" height="${b.h}" fill="${INK}" fill-opacity="${b.o}"/>`
  })
  // the barrel, open at the top, with a fill level
  s += `<path d="M985,330 L985,424 A 55 16 0 0 0 1095,424 L1095,330 A 55 16 0 0 1 985,330 Z" fill="${INK}" fill-opacity="0.2"/>`
  s += `<ellipse cx="1040" cy="330" rx="55" ry="16" fill="${INK}" fill-opacity="0.28"/>`
  s += `<g stroke="${INK}" fill="none" stroke-width="2.4">
      <ellipse cx="1040" cy="216" rx="55" ry="16" stroke-opacity="0.9"/>
      <line x1="985" y1="216" x2="985" y2="424" stroke-opacity="0.9"/>
      <line x1="1095" y1="216" x2="1095" y2="424" stroke-opacity="0.9"/>
      <path d="M985,424 A 55 16 0 0 0 1095,424" stroke-opacity="0.9"/>
      <path d="M985,268 A 55 16 0 0 0 1095,268" stroke-opacity="0.45" stroke-width="1.8"/>
      <path d="M985,356 A 55 16 0 0 0 1095,356" stroke-opacity="0.45" stroke-width="1.8"/>
    </g>`
  return s
}

// The margin call: the levered climb, then the stepped cascade of the unwind.
// Mirrors the in-article cover art in src/lib/covers.jsx.
function artMarginCall() {
  const rungs = [
    { x: 982, y: 262 },
    { x: 1024, y: 316 },
    { x: 1066, y: 368 },
    { x: 1108, y: 418 },
  ]
  let s = ''
  ;[200, 315, 430].forEach((y) => {
    s += `<line x1="722" y1="${y}" x2="1124" y2="${y}" stroke="${INK}" stroke-opacity="0.1"/>`
  })
  s += `<polyline points="726,428 780,415 834,388 888,320 940,208" fill="none" stroke="${INK}" stroke-opacity="0.85" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`
  s += `<circle cx="940" cy="208" r="6" fill="${INK}"/>`
  rungs.forEach((r, i) => {
    const p = i === 0 ? { x: 940, y: 208 } : rungs[i - 1]
    s += `<line x1="${p.x}" y1="${p.y}" x2="${r.x}" y2="${r.y}" stroke="${INK}" stroke-opacity="${(0.6 - i * 0.08).toFixed(2)}" stroke-width="2.6" stroke-linecap="round"/>`
    s += `<rect x="${r.x - 3}" y="${r.y}" width="6" height="${452 - r.y}" fill="${INK}" fill-opacity="${(0.16 - i * 0.025).toFixed(3)}"/>`
  })
  return s
}

// The forced seller: the run, the drop, the single block, then the bounce the
// seller no longer owned. Mirrors the in-article cover art in src/lib/covers.jsx.
function artForcedSeller() {
  const bounce = [
    { x: 976, h: 62 },
    { x: 1006, h: 61 },
    { x: 1036, h: 59 },
    { x: 1066, h: 56 },
    { x: 1096, h: 47 },
  ]
  const base = 452
  let s = ''
  ;[200, 315, 430].forEach((y) => {
    s += `<line x1="722" y1="${y}" x2="1124" y2="${y}" stroke="${INK}" stroke-opacity="0.1"/>`
  })
  s += `<polyline points="726,436 770,420 814,388 858,322 900,206" fill="none" stroke="${INK}" stroke-opacity="0.85" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`
  s += `<circle cx="900" cy="206" r="6" fill="${INK}"/>`
  s += `<line x1="900" y1="206" x2="936" y2="${base}" stroke="${INK}" stroke-opacity="0.55" stroke-width="2.6" stroke-linecap="round"/>`
  s += `<rect x="936" y="${base - 34}" width="22" height="34" fill="${INK}" fill-opacity="0.9"/>`
  bounce.forEach((b, i) => {
    s += `<rect x="${b.x}" y="${base - b.h}" width="22" height="${b.h}" fill="${INK}" fill-opacity="${(0.34 - i * 0.04).toFixed(2)}"/>`
  })
  return s
}

// ——— The borrowed hand: a year of drift, one official notch, half of it returned ———
function artBorrowedHand() {
  return `
    <g stroke="${INK}" stroke-opacity="0.16" stroke-dasharray="5 6">
      <line x1="712" y1="240" x2="1124" y2="240"/>
      <line x1="712" y1="338" x2="1124" y2="338"/>
    </g>
    <polyline points="716,400 758,392 800,378 842,368 884,348 926,330 968,302 1010,240" fill="none" stroke="${INK}" stroke-opacity="0.75" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="1010,240 1032,306 1050,338" fill="none" stroke="${INK}" stroke-opacity="0.9" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="1050,338 1086,306 1120,286" fill="none" stroke="${INK}" stroke-opacity="0.5" stroke-width="2.6" stroke-dasharray="7 6" stroke-linecap="round" stroke-linejoin="round"/>
    <g stroke="${INK}" stroke-linecap="round" stroke-width="2.6">
      <line x1="1022" y1="384" x2="1022" y2="352" stroke-opacity="0.55"/>
      <line x1="1042" y1="396" x2="1042" y2="364" stroke-opacity="0.28"/>
    </g>
    <circle cx="1010" cy="240" r="5.5" fill="${INK}"/>
    <circle cx="1050" cy="338" r="4.8" fill="${INK}" fill-opacity="0.6"/>
    <circle cx="1120" cy="286" r="6" fill="${INK}"/>`
}

// ——— The key man: one hub, every spoke runs through it, one line runs outside ———
function artKeyMan() {
  const hx = 880, hy = 315, n = 15
  let lines = '', dots = ''
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2
    const r = i % 2 ? 120 : 140
    const x = (hx + Math.cos(a) * r).toFixed(1), y = (hy + Math.sin(a) * r * 0.85).toFixed(1)
    lines += `<line x1="${hx}" y1="${hy}" x2="${x}" y2="${y}"/>`
    dots += `<circle cx="${x}" cy="${y}" r="4.5"/>`
  }
  return `
    <g stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6">${lines}</g>
    <g fill="${INK}" fill-opacity="0.55">${dots}</g>
    <line x1="${hx}" y1="${hy}" x2="1110" y2="200" stroke="${INK}" stroke-opacity="0.8" stroke-width="2.6" stroke-dasharray="8 7" stroke-linecap="round"/>
    <circle cx="1110" cy="200" r="8" fill="none" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="${hx}" cy="${hy}" r="13" fill="${INK}"/>`
}

function artTurbineQueue() {
  let out = `<line x1="700" y1="400" x2="1150" y2="400" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>`
  for (let i = 0; i < 4; i++) {
    const x = 760 + i * 112, y = 315, o = i === 0 ? 1 : Math.max(0.2, 0.62 - i * 0.12)
    let blades = ''
    for (let k = 0; k < 10; k++) {
      const a = (Math.PI * 2 * k) / 10
      blades += `<line x1="${(x + Math.cos(a) * 12).toFixed(1)}" y1="${(y + Math.sin(a) * 12).toFixed(1)}" x2="${(x + Math.cos(a + 0.5) * 40).toFixed(1)}" y2="${(y + Math.sin(a + 0.5) * 40).toFixed(1)}"/>`
    }
    out += `<g stroke="${INK}" stroke-opacity="${o}" stroke-width="${i === 0 ? 2.6 : 1.6}" fill="none"><circle cx="${x}" cy="${y}" r="44"/>${blades}<line x1="${x}" y1="${y + 44}" x2="${x}" y2="400"${i === 0 ? '' : ' stroke-dasharray="5 6"'}/></g>`
  }
  return out + `<circle cx="760" cy="315" r="12" fill="${INK}"/>`
}

function artCapacityGap() {
  let out = `<line x1="700" y1="420" x2="1150" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><line x1="700" y1="220" x2="1150" y2="220" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
  ;[250, 264, 278, 292, 306].forEach((y, i) => {
    const x = 722 + i * 84
    out += `<rect x="${x}" y="${y}" width="56" height="${420 - y}" fill="${INK}" fill-opacity="${i === 4 ? 0.9 : 0.2}"/><rect x="${x}" y="220" width="56" height="${y - 220}" fill="none" stroke="${INK}" stroke-opacity="${i === 4 ? 1 : 0.35}" stroke-width="1.6"/>`
  })
  return out
}

function artStorageHole() {
  const levels = [300, 318, 352, 390, 330]
  const tanks = levels.map((y, i) => `<rect x="${730 + i * 82}" y="200" width="58" height="230" rx="28" fill="none" stroke="${INK}" stroke-opacity="${i === 3 ? 1 : 0.35}" stroke-width="2"/><rect x="${738 + i * 82}" y="${y}" width="42" height="${422 - y}" rx="18" fill="${INK}" fill-opacity="${i === 3 ? 0.9 : 0.2}"/>`).join('')
  return `<line x1="710" x2="1140" y1="266" y2="266" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>${tanks}`
}

function artReadyMegawatts() {
  const bars = [0, 1, 2, 3, 4].map((i) => `<rect x="${725 + i * 82}" y="240" width="58" height="180" ${i < 3 ? `fill="${INK}" fill-opacity="0.88"` : `fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="7 7"`}/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${bars}`
}

function artPaperGigawatts() {
  const sheets = [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${720 + i * 12}" y="${200 + i * 5}" width="220" height="${220 - i * 5}" fill="none" stroke="${INK}" stroke-opacity="${(0.2 + i * 0.06).toFixed(2)}" stroke-width="2" stroke-dasharray="7 7"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${sheets}<rect x="1010" y="330" width="110" height="90" fill="${INK}" fill-opacity="0.9"/>`
}

function artBillionBarrelRefill() {
  const tops = [372, 248, 238, 228, 218]
  const tanks = tops.map((y, i) => `<rect x="${730 + i * 82}" y="200" width="58" height="220" fill="none" stroke="${INK}" stroke-opacity="${i === 0 ? 0.45 : 1}" stroke-width="2"/><rect x="${730 + i * 82}" y="${y}" width="58" height="${420 - y}" fill="${INK}" fill-opacity="${i === 0 ? 0.2 : 0.88}"/>`).join('')
  return `<line x1="710" x2="1140" y1="262" y2="262" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${tanks}`
}

function artGasLandlords() {
  const wells = [0, 1, 2, 3].map((i) => `<rect x="${730 + i * 62}" y="300" width="12" height="120" fill="${INK}" fill-opacity="0.35"/><line x1="${716 + i * 62}" x2="${756 + i * 62}" y1="300" y2="300" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${wells}<line x1="736" x2="1000" y1="360" y2="360" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><rect x="1000" y="260" width="120" height="160" fill="${INK}" fill-opacity="0.9"/>`
}

function artFullCost() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M730 420 L755 230 L780 420 M740 350 H770 M747 290 H763" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="820" y="320" width="80" height="100" fill="${INK}" fill-opacity="0.9"/><line x1="805" x2="915" y1="320" y2="320" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><rect x="930" y="260" width="80" height="160" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="7 7"/><rect x="1040" y="290" width="80" height="130" fill="${INK}" fill-opacity="0.55"/>`
}

function artThinCushion() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="740" y="200" width="160" height="220" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="740" y="270" width="160" height="150" fill="${INK}" fill-opacity="0.2"/><rect x="740" y="290" width="160" height="130" fill="${INK}" fill-opacity="0.88"/><line x1="720" x2="920" y1="290" y2="290" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><rect x="900" y="390" width="170" height="18" fill="${INK}" fill-opacity="0.9"/><rect x="1070" y="330" width="50" height="90" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/>`
}

function artSpareHours() {
  const h = [78, 74, 71, 70, 71, 76, 87, 99, 106, 107, 110, 112, 116, 121, 129, 141, 153, 156, 150, 135, 117, 103, 91, 82]
  const bars = h.map((v, i) => `<rect x="${722 + i * 17.5}" y="${420 - v}" width="12" height="${v}" fill="${INK}" fill-opacity="${i >= 15 && i <= 18 ? 0.9 : 0.2}"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><line x1="710" x2="1140" y1="258" y2="258" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>${bars}`
}

function artTenantSpread() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="740" y="350" width="150" height="70" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="960" y="350" width="150" height="70" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="795" y="315" width="40" height="27" fill="${INK}" fill-opacity="0.2"/><rect x="1015" y="200" width="40" height="142" fill="${INK}" fill-opacity="0.9"/><line x1="720" x2="1130" y1="342" y2="342" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
}

function artCoopGiant() {
  const cells = [0, 1, 2, 3, 4].map((i) => `<rect x="${880 + i * 50}" y="396" width="40" height="20" fill="${INK}" fill-opacity="0.2"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="730" y="350" width="50" height="70" fill="${INK}" fill-opacity="0.9"/><line x1="780" x2="870" y1="380" y2="380" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="870" y="200" width="260" height="186" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="9 8"/>${cells}`
}

function artUnhedgedYear() {
  const barrels = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i === 0 ? `<rect x="${725 + i * 52}" y="350" width="36" height="70" fill="${INK}" fill-opacity="0.9"/>` : `<rect x="${725 + i * 52}" y="350" width="36" height="70" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${barrels}<path d="M715 220 H860 V260 H1000 V290 H1135" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
}

function artFiftyMegawattLine() {
  const small = [0, 1, 2, 3, 4].map((i) => `<rect x="${725 + i * 40}" y="380" width="28" height="40" fill="${INK}" fill-opacity="0.2"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${small}<rect x="940" y="200" width="110" height="220" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="1065" y="320" width="50" height="100" fill="${INK}" fill-opacity="0.9"/><line x1="710" x2="1140" y1="368" y2="368" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
}

function artCountingGap() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="740" y="340" width="80" height="80" fill="${INK}" fill-opacity="0.2"/><rect x="860" y="350" width="80" height="70" fill="${INK}" fill-opacity="0.2"/><rect x="980" y="230" width="80" height="190" fill="${INK}" fill-opacity="0.9"/><line x1="720" x2="1080" y1="340" y2="340" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><line x1="1090" x2="1090" y1="230" y2="340" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/>`
}

function artPoweredShell() {
  const racks = [0, 1, 2, 3].map((i) => [0, 1].map((j) => `<rect x="${905 + i * 55}" y="${260 + j * 70}" width="38" height="48" fill="${INK}" fill-opacity="0.2"/>`).join('')).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="730" y="330" width="70" height="90" fill="${INK}" fill-opacity="0.9"/><line x1="800" x2="880" y1="360" y2="360" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><rect x="880" y="220" width="250" height="200" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/>${racks}`
}

function artInterruptibleReactor() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M730 420 V330 A45 45 0 0 1 820 330 V420" fill="${INK}" fill-opacity="0.2" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><path d="M835 420 V330 A45 45 0 0 1 925 330 V420" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><line x1="925" x2="975" y1="360" y2="360" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><line x1="975" x2="1010" y1="360" y2="330" stroke="${INK}" stroke-width="2.4"/><line x1="1015" x2="1040" y1="360" y2="360" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><rect x="1040" y="280" width="95" height="140" fill="${INK}" fill-opacity="0.9"/>`
}

function artEightDollarDiscount() {
  const up = [6, 5, 0, 18, 100, 80, 52].map((h, i) => `<rect x="${725 + i * 40}" y="${330 - h}" width="26" height="${h}" fill="${INK}" fill-opacity="0.2"/>`).join('')
  const down = [8, 10, 10, 26].map((h, i) => `<rect x="${1005 + i * 28}" y="330" width="18" height="${h}" fill="${INK}" fill-opacity="0.2"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${up}${down}<rect x="1115" y="330" width="24" height="42" fill="${INK}" fill-opacity="0.9"/><line x1="710" x2="1140" y1="330" y2="330" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
}

function artMothballLane() {
  const plants = [0, 1, 2].map((i) => `<rect x="${725 + i * 85}" y="330" width="65" height="90" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/><rect x="${770 + i * 85}" y="270" width="14" height="60" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${plants}<line x1="960" x2="1020" y1="370" y2="370" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/><rect x="1020" y="300" width="115" height="120" fill="${INK}" fill-opacity="0.9"/>`
}

function artCashMegawatt() {
  const coins = [0, 1, 2, 3, 4].map((i) => `<rect x="740" y="${370 - i * 26}" width="120" height="18" rx="9" fill="${INK}" fill-opacity="0.9"/>`).join('')
  return `<line x1="710" x2="1140" y1="392" y2="392" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${coins}<rect x="960" y="300" width="160" height="92" fill="${INK}" fill-opacity="0.18"/><rect x="1072" y="230" width="28" height="70" fill="${INK}" fill-opacity="0.18"/><line x1="860" x2="960" y1="330" y2="330" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
}

function artEmptyTanker() {
  const ship = (x, y, style) => `<path d="M${x} ${y} h120 l-13 38 h-96 z" ${style}/><rect x="${x + 10}" y="${y - 32}" width="22" height="32" ${style}/>`
  const solid = `fill="${INK}" fill-opacity="0.9"`
  const empty = `fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"`
  return `<line x1="710" x2="1140" y1="350" y2="350" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>${ship(725, 326, solid)}${ship(865, 308, empty)}${ship(1005, 308, empty)}`
}

function artDearerMile() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M765 420 L790 335 L815 420 M750 356 H830" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2.4"/><path d="M985 420 L1030 240 H1046 L1091 420 H1073 L1038 284 L1003 420 Z" fill="${INK}" fill-opacity="0.9"/><rect x="972" y="274" width="132" height="9" fill="${INK}" fill-opacity="0.9"/><path d="M830 356 Q915 382 972 279" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>`
}

function artUsedPlant() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M965 420 V300 H1005 V220 H1035 V300 H1095 V420" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-width="2.4" stroke-dasharray="9 8"/><path d="M750 420 V360 H790 V320 H820 V360 H880 V420 Z" fill="${INK}" fill-opacity="0.9"/><rect x="828" y="334" width="52" height="20" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M834 354 L848 334 M850 354 L864 334 M866 354 L880 334" stroke="${INK}" stroke-width="2.4"/>`
}

function artVacantSlot() {
  const bays = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const x = 722 + i * 52
    const box = i < 2 ? `fill="${INK}" fill-opacity="0.9"` : `fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2"`
    return `<line x1="${x + 18}" x2="${x + 18}" y1="270" y2="320" stroke="${INK}" stroke-opacity="0.45" stroke-width="1.8"/><rect x="${x}" y="320" width="36" height="100" ${box}/>`
  }).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><line x1="715" x2="1135" y1="270" y2="270" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 8"/>${bays}`
}

function artBackupSwitch() {
  const drops = [0, 1, 2, 3, 4, 5].map((i) => {
    const x = 745 + i * 74
    return `<line x1="${x}" x2="${x}" y1="250" y2="276" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/><line x1="${x}" x2="${x + 15}" y1="276" y2="292" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/><line x1="${x}" x2="${x}" y1="300" y2="318" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/><rect x="${x - 25}" y="318" width="50" height="70" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8"/><rect x="${x - 15}" y="388" width="30" height="32" fill="${INK}" fill-opacity="0.9"/>`
  }).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><line x1="715" x2="1135" y1="250" y2="250" stroke="${INK}" stroke-width="2.4"/>${drops}`
}

function artStrandedBarrel() {
  const barrels = [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${730 + i * 44}" y="366" width="32" height="54" fill="${INK}" fill-opacity="${(0.25 + i * 0.13).toFixed(2)}"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${barrels}<line x1="715" x2="1000" y1="320" y2="320" stroke="${INK}" stroke-width="2.4"/><line x1="860" x2="860" y1="320" y2="286" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/><line x1="848" x2="872" y1="279" y2="270" stroke="${INK}" stroke-width="2.4"/><rect x="834" y="222" width="52" height="40" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="6 6"/><path d="M1000 302 L1036 338 L1036 302 L1000 338 Z" fill="${INK}" fill-opacity="0.9"/><line x1="1036" x2="1135" y1="320" y2="320" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6" stroke-dasharray="6 6"/>`
}

function artThreeYearClock() {
  const ticks = Array.from({ length: 13 }, (_, i) => `<line x1="${715 + i * 35}" x2="${715 + i * 35}" y1="420" y2="${i % 3 === 0 ? 434 : 428}" stroke="${INK}" stroke-opacity="0.4" stroke-width="1.6"/>`).join('')
  return `<line x1="715" x2="1135" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${ticks}<rect x="715" y="260" width="105" height="44" fill="${INK}"/><rect x="820" y="260" width="70" height="44" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="6 6"/><rect x="715" y="334" width="420" height="44" fill="${INK}" fill-opacity="0.25"/><line x1="820" x2="820" y1="226" y2="420" stroke="${INK}" stroke-width="2.4"/>`
}

function artClaimedReactor() {
  const towers = [725, 835].map((x) => `<path d="M${x} 420 Q${x + 32} 330 ${x + 18} 250 L${x + 80} 250 Q${x + 66} 330 ${x + 98} 420 Z" fill="${INK}" fill-opacity="0.85"/><line x1="${x + 49}" x2="${x + 49}" y1="250" y2="224" stroke="${INK}" stroke-width="2.4"/><rect x="${x + 49}" y="212" width="34" height="19" fill="${INK}"/>`).join('')
  const units = [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${956 + i * 30}" y="368" width="20" height="52" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="5 5"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>${towers}${units}`
}

function artFirstCut() {
  const sites = [715, 785, 855, 925].map((x) => `<line x1="${x + 25}" x2="${x + 25}" y1="250" y2="330" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8"/><rect x="${x}" y="330" width="50" height="90" fill="${INK}" fill-opacity="0.85"/>`).join('')
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><line x1="710" x2="985" y1="250" y2="250" stroke="${INK}" stroke-width="2.4"/><line x1="985" x2="1022" y1="250" y2="222" stroke="${INK}" stroke-width="2.4"/><line x1="1030" x2="1140" y1="250" y2="250" stroke="${INK}" stroke-opacity="0.4" stroke-width="2.4"/><circle cx="985" cy="250" r="5" fill="${INK}"/><circle cx="1030" cy="250" r="5" fill="none" stroke="${INK}" stroke-width="2"/>${sites}<line x1="1090" x2="1090" y1="250" y2="330" stroke="${INK}" stroke-opacity="0.4" stroke-width="1.8" stroke-dasharray="6 6"/><rect x="1065" y="330" width="50" height="90" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="6 6"/>`
}

function artTenantsLoan() {
  return `<line x1="710" x2="1140" y1="420" y2="420" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="750" y="360" width="110" height="60" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/><rect x="980" y="360" width="110" height="60" fill="${INK}" fill-opacity="0.85"/><rect x="980" y="294" width="110" height="60" fill="${INK}" fill-opacity="0.85"/><path d="M1035 284 C 1010 200, 835 200, 805 344" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="7 6"/><path d="M797 332 L805 347 L816 334" fill="none" stroke="${INK}" stroke-width="2.4"/>`
}

function artPatientLender() {
  const owed = [935, 988, 1041, 1094].map((x, i) => `<rect x="${x}" y="208" width="38" height="42" rx="4" fill="${INK}" fill-opacity="${(0.28 + i * 0.19).toFixed(2)}"/>`).join('')
  return `<line x1="710" x2="1140" y1="250" y2="250" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><line x1="780" x2="780" y1="212" y2="280" stroke="${INK}" stroke-width="2.4"/><rect x="725" y="280" width="110" height="150" rx="46" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M725 384 H835 A46 46 0 0 1 789 430 H771 A46 46 0 0 1 725 384 Z" fill="${INK}" fill-opacity="0.85"/><line x1="850" x2="925" y1="230" y2="230" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="6 8"/>${owed}`
}

function artQuietClause() {
  const lines = [212, 236, 260, 308, 332, 356, 380].map((y) => `<line x1="742" x2="878" y1="${y}" y2="${y}" stroke="${INK}" stroke-opacity="0.28" stroke-width="3"/>`).join('')
  return `<rect x="720" y="180" width="180" height="232" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/>${lines}<rect x="742" y="279" width="136" height="9" fill="${INK}"/><line x1="878" x2="1050" y1="283" y2="283" stroke="${INK}" stroke-width="2" stroke-dasharray="6 7"/><rect x="985" y="307" width="52" height="105" fill="${INK}" fill-opacity="0.3"/><rect x="1050" y="262" width="52" height="150" fill="${INK}" fill-opacity="0.88"/><line x1="962" x2="1130" y1="412" y2="412" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/>`
}

function artBuyoutClause() {
  const bars = [950, 974, 998, 1022, 1046].map((x) => `<line x1="${x}" x2="${x}" y1="230" y2="400" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/>`).join('')
  return `<line x1="710" x2="1140" y1="400" y2="400" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M730 400 V230 H875 V400" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M875 230 L828 256 V418 L875 400" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="1.8"/><circle cx="780" cy="325" r="22" fill="${INK}" fill-opacity="0.85"/><path d="M926 400 V230 H1070 V400" fill="none" stroke="${INK}" stroke-width="2.4"/>${bars}<path d="M1086 400 C 1096 360, 1096 330, 1090 300 H1134 C 1128 330, 1128 360, 1138 400 Z" fill="none" stroke="${INK}" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="6 7"/>`
}

function artOilDetour() {
  return `<line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M768 410 L796 300 L824 410 M780 364 H812" fill="none" stroke="${INK}" stroke-width="2.4"/><line x1="720" y1="324" x2="872" y2="278" stroke="${INK}" stroke-width="6"/><path d="M720 300 C 705 312, 705 334, 713 348 L728 344 L728 306 Z" fill="${INK}" fill-opacity="0.88"/><line x1="713" y1="348" x2="713" y2="410" stroke="${INK}" stroke-width="2"/><circle cx="867" cy="370" r="22" fill="${INK}" fill-opacity="0.3"/><line x1="872" y1="278" x2="867" y2="370" stroke="${INK}" stroke-width="2"/><path d="M902 410 C 930 220, 970 220, 1000 410 M1016 410 V330 H1090 V410 M1104 410 V260 H1124 V410" fill="none" stroke="${INK}" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="6 7"/>`
}

function artBudgetBarrel() {
  return `<line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M715 300 L770 250 L820 322 L875 214 L925 272 L980 198 L1035 252 L1085 208 L1130 234" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 7"/><line x1="715" y1="312" x2="1130" y2="312" stroke="${INK}" stroke-width="5"/><rect x="880" y="332" width="90" height="78" fill="${INK}" fill-opacity="0.88"/><path d="M873 332 H977 M873 410 H977" stroke="${INK}" stroke-width="5"/>`
}

function artOffSwitch() {
  return `<path d="M720 400 V350 M762 400 V336 M804 400 V342 M846 400 V312 M888 400 V290 M930 400 V252 M972 400 V236 M1014 400 V230 M1056 400 V262 M1098 400 V320" stroke="${INK}" stroke-opacity="0.32" stroke-width="12"/><line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.5" stroke-width="1.6"/><rect x="878" y="276" width="92" height="134" rx="8" fill="${INK}" fill-opacity="0.88"/><path d="M924 276 V232" stroke="${INK}" stroke-width="5"/><circle cx="924" cy="222" r="10" fill="none" stroke="${INK}" stroke-width="4"/>`
}

function artBorrowedRating() {
  return `<line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.5" stroke-width="1.6"/><rect x="735" y="230" width="76" height="180" fill="${INK}" fill-opacity="0.88"/><path d="M811 254 H1100" stroke="${INK}" stroke-width="5"/><path d="M910 410 V346 H950 V410 M975 410 V312 H1015 V410 M1040 410 V330 H1080 V410" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 7"/><path d="M930 254 V346 M995 254 V312 M1060 254 V330" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/><circle cx="1100" cy="254" r="8" fill="${INK}"/>`
}

function artOpenDock() {
  return `<line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M712 410 V290 H822 V410 M712 320 H822 M740 320 V410 M794 320 V410" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M822 302 H872 L900 332" fill="none" stroke="${INK}" stroke-width="4"/><path d="M872 366 H1130 L1106 410 H894 Z" fill="${INK}" fill-opacity="0.88"/><path d="M904 366 A28 28 0 0 1 960 366 M968 366 A28 28 0 0 1 1024 366 M1032 366 A28 28 0 0 1 1088 366" fill="none" stroke="${INK}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="6 7"/><path d="M1096 366 V322 H1118 V366" fill="none" stroke="${INK}" stroke-width="2.4"/>`
}

function artCheapAcre() {
  return `<path d="M700 410 L760 380 H1140 L1080 410 Z" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 7"/><path d="M880 410 L940 380 H984 L924 410 Z" fill="${INK}" fill-opacity="0.88"/><path d="M770 396 L790 250 L810 396 M778 340 H802 M762 272 H818 M770 292 H810 M1030 396 L1050 250 L1070 396 M1038 340 H1062 M1022 272 H1078 M1030 292 H1070" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M818 272 Q920 320 1022 272 M810 292 Q920 344 1030 292" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-width="2"/>`
}

function artSecondBuyer() {
  return `<rect x="720" y="300" width="130" height="100" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 7"/><rect x="980" y="300" width="130" height="100" fill="${INK}" fill-opacity="0.88"/><path d="M1000 300 V272 H1022 V300 M1050 300 V272 H1072 V300 M785 278 Q910 190 1036 254 M1018 236 L1038 255 L1012 260" fill="none" stroke="${INK}" stroke-width="2.4"/>`
}

function artFullTank() {
  return `<path d="M810 410 V240 Q920 196 1030 240 V410 Z" fill="none" stroke="${INK}" stroke-width="2.4"/><rect x="820" y="258" width="200" height="144" fill="${INK}" fill-opacity="0.88"/><path d="M784 330 H1056" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 7"/><path d="M720 384 H810 M1030 384 H1120 M1080 370 V398 M1066 370 H1094" fill="none" stroke="${INK}" stroke-width="2.4"/>`
}

function artLongRebate() {
  return `<line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><path d="M716 410 V250 H770 V410 Z" fill="${INK}" fill-opacity="0.88"/><path d="M790 410 V296 H844 V410 M864 410 V330 H918 V410 M938 410 V358 H992 V410 M1012 410 V378 H1066 V410 M1084 410 V392 H1134 V410" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M744 224 Q860 230 940 310 T1132 372" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="6 7"/>`
}

function artEarlyLoad() {
  return `<line x1="700" x2="1140" y1="410" y2="410" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.6"/><rect x="726" y="272" width="140" height="138" fill="${INK}" fill-opacity="0.88"/><path d="M948 410 V330 H1012 V410 M1044 410 V330 H1108 V410 M970 330 V250 H990 V330 M1066 330 V250 H1086 V330" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 7"/><path d="M876 370 H934 M920 357 L935 370 L920 383" fill="none" stroke="${INK}" stroke-width="2.4"/>`
}

const ART = {
  'the-early-load': artEarlyLoad,
  'the-long-rebate': artLongRebate,
  'the-full-tank': artFullTank,
  'the-second-buyer': artSecondBuyer,
  'the-cheap-acre': artCheapAcre,
  'the-open-dock': artOpenDock,
  'the-borrowed-rating': artBorrowedRating,
  'the-off-switch': artOffSwitch,
  'the-budget-barrel': artBudgetBarrel,
  'the-oil-detour': artOilDetour,
  'the-buyout-clause': artBuyoutClause,
  'the-quiet-clause': artQuietClause,
  'the-patient-lender': artPatientLender,
  'the-tenants-loan': artTenantsLoan,
  'the-first-cut': artFirstCut,
  'the-claimed-reactor': artClaimedReactor,
  'the-three-year-clock': artThreeYearClock,
  'the-stranded-barrel': artStrandedBarrel,
  'the-backup-switch': artBackupSwitch,
  'the-vacant-slot': artVacantSlot,
  'the-used-plant': artUsedPlant,
  'the-dearer-mile': artDearerMile,
  'the-empty-tanker': artEmptyTanker,
  'the-cash-megawatt': artCashMegawatt,
  'the-mothball-lane': artMothballLane,
  'the-eight-dollar-discount': artEightDollarDiscount,
  'the-interruptible-reactor': artInterruptibleReactor,
  'the-powered-shell': artPoweredShell,
  'the-counting-gap': artCountingGap,
  'the-fifty-megawatt-line': artFiftyMegawattLine,
  'the-unhedged-year': artUnhedgedYear,
  'the-co-op-giant': artCoopGiant,
  'the-tenant-spread': artTenantSpread,
  'the-spare-hours': artSpareHours,
  'the-thin-cushion': artThinCushion,
  'the-full-cost': artFullCost,
  'the-gas-landlords': artGasLandlords,
  'the-billion-barrel-refill': artBillionBarrelRefill,
  'the-paper-gigawatts': artPaperGigawatts,
  'the-ready-megawatts': artReadyMegawatts,
  'the-storage-hole': artStorageHole,
  'the-capacity-gap': artCapacityGap,
  'the-turbine-queue': artTurbineQueue,
  'the-key-man': artKeyMan,
  'the-borrowed-hand': artBorrowedHand,
  'the-token-economy': artTokenEconomy,
  'the-margin-call': artMarginCall,
  'the-forced-seller': artForcedSeller,
  'the-measuring-stick': artMeasuringStick,
  'the-gigawatt-land-grab': artGigawatt,
  'the-deepseek-discount': artDeepseek,
  'the-kimi-shock': artMoonshot,
  'the-barrel-of-intelligence': artBarrel,
}

function artDefault() {
  return `
    <g stroke="${INK}" stroke-opacity="0.5" stroke-width="2.4" fill="none">
      <circle cx="918" cy="315" r="110"/>
      <path d="M835,388 L918,200 L1001,388 Z" stroke-opacity="0.7"/>
    </g>`
}

function buildCard({ title, kicker, art }) {
  const lines = wrapTitle(title, 50, 590, 4)
  const lineH = 62
  const titleStartY = 300 - ((lines.length - 1) * lineH) / 2 + 18
  const tspans = lines
    .map((ln, i) => `<tspan x="64" y="${titleStartY + i * lineH}">${esc(ln)}</tspan>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${PAPER}"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="${INK}" stroke-opacity="0.12"/>
  <!-- header -->
  ${hexMark(80, 78, 15)}
  <text x="106" y="86" font-family="Sora" font-size="26" font-weight="600" fill="${INK}">Polygon</text>
  <text x="214" y="86" font-family="IBM Plex Mono Medium" font-size="15" letter-spacing="3" fill="${MUTED}">DIGITAL</text>
  <text x="${W - 64}" y="86" text-anchor="end" font-family="IBM Plex Mono Medium" font-size="14" letter-spacing="4" fill="${MUTED}">${esc(kicker)}</text>
  <line x1="64" y1="118" x2="${W - 64}" y2="118" stroke="${INK}" stroke-opacity="0.1"/>
  <!-- art plate -->
  <rect x="${PLATE.x - 8}" y="${PLATE.y - 8}" width="${PLATE.w + 16}" height="${PLATE.h + 16}" fill="${INK}" fill-opacity="0.035" stroke="${INK}" stroke-opacity="0.12"/>
  ${art()}
  <!-- title -->
  <text font-family="Sora" font-size="50" font-weight="500" fill="${INK}" letter-spacing="-0.5">${tspans}</text>
  <!-- footer -->
  <line x1="64" y1="540" x2="${W - 64}" y2="540" stroke="${INK}" stroke-opacity="0.1"/>
  <text x="64" y="576" font-family="IBM Plex Mono Medium" font-size="15" letter-spacing="2" fill="${INK}">polygond.com</text>
  <text x="${W - 64}" y="576" text-anchor="end" font-family="IBM Plex Mono Medium" font-size="14" letter-spacing="3" fill="${MUTED}">MARKET ANALYSIS · WITH CONVICTION</text>
</svg>`
}

// ——— photo card: the post's own photograph, full bleed, title over a scrim ———
const PILLAR_LABEL = { 'oil-gas': 'OIL & GAS', power: 'POWER', 'ai-infra': 'AI INFRASTRUCTURE', capital: 'CAPITAL' }
const TAG_TO_PILLAR = { energy: 'oil-gas', oil: 'oil-gas', gas: 'oil-gas', power: 'power', ai: 'ai-infra', macro: 'capital', credit: 'capital', markets: 'capital' }
const pillarOfPost = (p) => p.pillar || p.tags.map((t) => TAG_TO_PILLAR[t]).find(Boolean) || ''

function fmtDate(iso) {
  if (!iso) return ''
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).toUpperCase()
}

function whiteMark(cx, cy, s) {
  const sc = s / 50
  return markSvg('#FFFFFF', (px, py) => [cx + (px - 50) * sc, cy + (py - 50) * sc])
}

function buildPhotoCard({ title, label, date, photo }) {
  // headline: the part before the colon carries the card; keep it big
  const lines = wrapTitle(title, 52, 900, 3)
  const lineH = 62
  const lastY = 500
  const firstY = lastY - (lines.length - 1) * lineH
  const tspans = lines.map((ln, i) => `<tspan x="64" y="${firstY + i * lineH}">${esc(ln)}</tspan>`).join('')
  const pillW = label ? Math.round(label.length * 10.4 + 40) : 0
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="scrimB" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0B0C0E" stop-opacity="0.55"/>
      <stop offset="0.28" stop-color="#0B0C0E" stop-opacity="0.08"/>
      <stop offset="0.5" stop-color="#0B0C0E" stop-opacity="0.25"/>
      <stop offset="1" stop-color="#0B0C0E" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="scrimL" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0B0C0E" stop-opacity="0.55"/>
      <stop offset="0.7" stop-color="#0B0C0E" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#0B0C0E"/>
  ${coverImage(photo, 0, 0, W, H)}
  <rect width="${W}" height="${H}" fill="url(#scrimB)"/>
  <rect width="${W}" height="${H}" fill="url(#scrimL)"/>
  <!-- header -->
  ${whiteMark(82, 74, 16)}
  <text x="110" y="83" font-family="Plus Jakarta Sans" font-size="27" font-weight="500" fill="#FFFFFF">Polygon Digital</text>
  ${label ? `<rect x="${W - 64 - pillW}" y="52" width="${pillW}" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.94"/>
  <text x="${W - 64 - pillW / 2}" y="78" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="16" font-weight="500" letter-spacing="1.6" fill="#18181b">${esc(label)}</text>` : ''}
  <!-- title -->
  <text font-family="Plus Jakarta Sans" font-size="52" font-weight="500" fill="#FFFFFF" letter-spacing="-1">${tspans}</text>
  <!-- footer -->
  <text x="64" y="${H - 44}" font-family="IBM Plex Mono Medium" font-size="17" letter-spacing="2.5" fill="#FFFFFF" fill-opacity="0.9">POLYGOND.COM${date ? `  ·  ${esc(date)}` : ''}</text>
  <text x="${W - 40}" y="${H - 20}" text-anchor="end" font-family="IBM Plex Mono" font-size="11" fill="#FFFFFF" fill-opacity="0.6">${esc(photo.credit)}</text>
</svg>`
}

// ——— render ———
const fontFiles = [
  join(fontDir, 'Sora.ttf'),
  join(fontDir, 'PlusJakartaSans-400.ttf'),
  join(fontDir, 'PlusJakartaSans-500.ttf'),
  join(fontDir, 'PlexMono-500.ttf'),
  join(fontDir, 'PlexMono-400.ttf'),
]

function rasterize(svg, outPath) {
  const r = new Resvg(svg, {
    background: PAPER,
    fitTo: { mode: 'width', value: W },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Sora' },
  })
  writeFileSync(outPath, r.render().asPng())
}

const posts = loadPosts()
for (const post of posts) {
  const photo = cardPhoto(post.slug)
  const art = ART[post.slug] || artDefault
  const kicker = post.tags.length ? `RESEARCH NOTE · ${post.tags[0].toUpperCase()}` : 'RESEARCH NOTE'
  const svg = photo
    ? buildPhotoCard({ title: post.title, label: PILLAR_LABEL[pillarOfPost(post)] || 'RESEARCH NOTE', date: fmtDate(post.date), photo })
    : buildCard({ title: post.title, kicker, art })
  rasterize(svg, join(outDir, `${post.slug}.png`))
  console.log('wrote', `public/og/${post.slug}.png`)
}

// default homepage card
const defaultSvg = buildCard({
  title: 'Market analysis with conviction.',
  kicker: 'RESEARCH NOTES',
  art: artDefault,
})
rasterize(defaultSvg, join(outDir, 'default.png'))
console.log('wrote', 'public/og/default.png')

// —— one card per Desk explainer, so every shared page has its own graphic ——
const learnDir = join(root, 'src', 'learn')
const deskOut = join(outDir, 'desk')
mkdirSync(deskOut, { recursive: true })
let deskCount = 0
for (const f of readdirSync(learnDir).filter((f) => f.endsWith('.md'))) {
  const slug = f.replace(/\.md$/, '')
  const meta = parseFrontmatter(readFileSync(join(learnDir, f), 'utf8'))
  rasterize(buildCard({ title: meta.title || slug, kicker: 'THE DESK · EXPLAINER', art: artDefault }), join(deskOut, `${slug}.png`))
  deskCount++
}
console.log(`wrote ${deskCount} desk explainer cards to public/og/desk/`)

// Brief card: dark ground, the issue's three items as a numbered list.
function buildBriefCard({ kicker, items }) {
  const rows = items.slice(0, 3).map((t, i) => {
    const lines = wrapTitle(t, 34, 1040, 2)
    return { n: i + 1, lines }
  })
  let y = 236
  let body = ''
  for (const r of rows) {
    body += `<text x="64" y="${y}" font-family="IBM Plex Mono Medium" font-size="30" fill="#FFFFFF" fill-opacity="0.45">0${r.n}</text>`
    body += `<text font-family="Plus Jakarta Sans" font-size="34" font-weight="500" fill="#FFFFFF" letter-spacing="-0.4">${r.lines
      .map((ln, j) => `<tspan x="130" y="${y + j * 42}">${esc(ln)}</tspan>`)
      .join('')}</text>`
    y += r.lines.length * 42 + 52
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#0B0C0E"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#FFFFFF" stroke-opacity="0.12"/>
  ${whiteMark(82, 78, 16)}
  <text x="110" y="87" font-family="Plus Jakarta Sans" font-size="27" font-weight="500" fill="#FFFFFF">Polygon Digital</text>
  <text x="${W - 64}" y="86" text-anchor="end" font-family="IBM Plex Mono Medium" font-size="15" letter-spacing="3" fill="#FFFFFF" fill-opacity="0.6">${esc(kicker)}</text>
  <text x="64" y="160" font-family="Plus Jakarta Sans" font-size="22" font-weight="500" letter-spacing="3" fill="#FFFFFF" fill-opacity="0.6">THIS WEEK: THREE CHANGES THAT MATTER</text>
  ${body}
  <line x1="64" y1="540" x2="${W - 64}" y2="540" stroke="#FFFFFF" stroke-opacity="0.14"/>
  <text x="64" y="578" font-family="IBM Plex Mono Medium" font-size="16" letter-spacing="2.5" fill="#FFFFFF">POLYGOND.COM/BRIEF</text>
  <text x="${W - 64}" y="578" text-anchor="end" font-family="IBM Plex Mono Medium" font-size="14" letter-spacing="3" fill="#FFFFFF" fill-opacity="0.6">WHAT CHANGED · WHY · WHAT TO WATCH</text>
</svg>`
}

// —— one card per weekly brief ——
const briefDir = join(root, 'src', 'briefs')
const briefOut = join(outDir, 'brief')
mkdirSync(briefOut, { recursive: true })
if (existsSync(briefDir)) {
  for (const f of readdirSync(briefDir).filter((f) => f.endsWith('.md'))) {
    const slug = f.replace(/\.md$/, '')
    const text = readFileSync(join(briefDir, f), 'utf8')
    const meta = parseFrontmatter(text)
    const kicker = `WEEKLY BRIEF${meta.issue ? ` · ISSUE ${meta.issue}` : ''} · ${fmtDate(meta.date || slug)}`
    // the three items are the numbered "## 1. ..." headings
    const items = [...text.matchAll(/^##\s+\d+\.\s+(.+)$/gm)].map((m) => m[1].trim())
    const svg = items.length
      ? buildBriefCard({ kicker, items })
      : buildCard({ title: meta.title || slug, kicker, art: artDefault })
    rasterize(svg, join(briefOut, `${slug}.png`))
    console.log('wrote', `public/og/brief/${slug}.png`)
  }
}
