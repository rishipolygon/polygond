// Polygon chart kit. One module draws every chart, for the website and for
// Instagram, so the two always look the same.
//
//   import { chart, figure } from './scripts/charts/svg.mjs'
//   chart({ type: 'hbar', data: [{ label: 'LNG 2026', value: 3.7 }], highlight: 0 })
//   figure({ title, subtitle, source, note, spec })   // <figure class="fig"> block for a post
//
// Chart spec:
//   type       'hbar' | 'bar' | 'line'
//   data       hbar/bar: [{ label, value, display? }]
//              line:     { x: ['2020', ...], series: [{ name, values: [..], highlight? }] }
//   highlight  index of the bar to emphasise (bar charts). Lines: series.highlight = true
//   unit       suffix for value labels, e.g. ' Bcf/d'
//   decimals   value label precision (default: auto)
//   width/height  viewBox size (defaults suit the site; Instagram passes its own)
//   theme      'site' (currentColor, inherits light/dark) | 'ink' (Instagram dark)
//
// Rules from BRAND.md: one emphasised element per chart (solid, the rest faded),
// no colour, direct labels, no legends unless unavoidable, no dual axes.

const THEMES = {
  site: { hot: 'currentColor', fg: 'currentColor', muted: 'currentColor', mutedOpacity: 0.55, grid: 'currentColor', gridOpacity: 0.12, base: 'currentColor', baseOpacity: 0.32, font: "'IBM Plex Mono', monospace", labelFont: "'Manrope Variable', sans-serif" },
  ink: { hot: '#F5F4F1', fg: '#F5F4F1', muted: '#8E9095', mutedOpacity: 1, grid: '#F5F4F1', gridOpacity: 0.12, base: '#F5F4F1', baseOpacity: 0.32, font: 'Plus Jakarta Sans', labelFont: 'Plus Jakarta Sans' },
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function fmt(v, decimals) {
  if (typeof v !== 'number') return String(v)
  if (decimals != null) return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  const d = Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 1 ? 1 : 2
  return v.toLocaleString('en-US', { maximumFractionDigits: d })
}

// "Nice" axis maximum and tick step.
function niceScale(max, ticks = 4) {
  if (max <= 0) return { max: 1, step: 0.25 }
  const raw = max / ticks
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)
  return { max: Math.ceil(max / step) * step, step }
}

function hbar(spec, t, W, H, s) {
  const { data, highlight = -1, unit = '', decimals } = spec
  const labelW = spec.labelWidth ?? Math.round(W * 0.3)
  const valueW = Math.round(W * 0.16)
  const plotW = W - labelW - valueW - 24
  const max = Math.max(...data.map((d) => d.value)) || 1
  const rowH = H / data.length
  const barH = Math.min(rowH * 0.56, 46 * s)
  const fs = 13 * s
  let out = ''
  data.forEach((d, i) => {
    const y = i * rowH + (rowH - barH) / 2
    const w = Math.max(2, (d.value / max) * plotW)
    const hot = i === highlight
    out += `<text x="${labelW - 14}" y="${y + barH / 2 + fs * 0.35}" text-anchor="end" font-family="${t.labelFont}" font-size="${fs}" font-weight="600" fill="${t.fg}">${esc(d.label)}</text>`
    out += `<rect x="${labelW}" y="${y}" width="${w}" height="${barH}" fill="${hot ? t.hot : t.base}"${hot ? '' : ` fill-opacity="${t.baseOpacity}"`}/>`
    out += `<text x="${labelW + w + 10}" y="${y + barH / 2 + fs * 0.35}" font-family="${t.font}" font-size="${fs}" font-weight="500" fill="${hot ? t.hot : t.fg}">${esc(d.display ?? fmt(d.value, decimals) + unit)}</text>`
  })
  return out
}

function bar(spec, t, W, H, s) {
  const { data, highlight = -1, unit = '', decimals } = spec
  const fs = 12 * s
  const top = 26 * s, bottom = 30 * s, left = 4, right = 4
  const plotH = H - top - bottom
  const plotW = W - left - right
  const { max, step } = niceScale(Math.max(...data.map((d) => d.value)))
  const slot = plotW / data.length
  const bw = slot * 0.62
  let out = ''
  for (let v = step; v <= max + 1e-9; v += step) {
    const y = top + plotH - (v / max) * plotH
    out += `<line x1="${left}" x2="${W - right}" y1="${y}" y2="${y}" stroke="${t.grid}" stroke-opacity="${t.gridOpacity}"/>`
  }
  out += `<line x1="${left}" x2="${W - right}" y1="${top + plotH}" y2="${top + plotH}" stroke="${t.fg}" stroke-opacity="0.5"/>`
  data.forEach((d, i) => {
    const h = (d.value / max) * plotH
    const x = left + i * slot + (slot - bw) / 2
    const y = top + plotH - h
    const hot = i === highlight
    out += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${hot ? t.hot : t.base}"${hot ? '' : ` fill-opacity="${t.baseOpacity}"`}/>`
    out += `<text x="${x + bw / 2}" y="${y - 8 * s}" text-anchor="middle" font-family="${t.font}" font-size="${fs}" fill="${hot ? t.hot : t.fg}">${esc(d.display ?? fmt(d.value, decimals) + unit)}</text>`
    out += `<text x="${x + bw / 2}" y="${H - 8 * s}" text-anchor="middle" font-family="${t.font}" font-size="${fs}" fill="${t.muted}"${t.mutedOpacity < 1 ? ` fill-opacity="${t.mutedOpacity}"` : ''}>${esc(d.label)}</text>`
  })
  return out
}

function line(spec, t, W, H, s) {
  const { data, unit = '', decimals } = spec
  const fs = 12 * s
  const top = 20 * s, bottom = 30 * s, left = 4, right = 120 * s
  const plotH = H - top - bottom
  const plotW = W - left - right
  const all = data.series.flatMap((se) => se.values.filter((v) => v != null))
  const minRaw = Math.min(...all)
  const min0 = spec.zero === false ? minRaw - (Math.max(...all) - minRaw) * 0.1 : Math.min(0, minRaw)
  const { max, step } = niceScale(Math.max(...all) - min0)
  // Below zero, snap the floor to a whole step so a tick lands on 0 and the
  // premium/discount line is visible; charts at or above zero are unchanged.
  const min = min0 < 0 && spec.zero !== false ? Math.floor(min0 / step) * step : min0
  const top_ = min < min0 ? Math.ceil(Math.max(...all) / step) * step : min + max
  const n = data.x.length
  const X = (i) => left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW)
  const Y = (v) => top + plotH - ((v - min) / (top_ - min)) * plotH
  let out = ''
  for (let v = min + step; v <= top_ + 1e-9; v += step) {
    const zeroLine = min < 0 && Math.abs(v) < 1e-9
    out += `<line x1="${left}" x2="${left + plotW}" y1="${Y(v)}" y2="${Y(v)}" stroke="${zeroLine ? t.base : t.grid}" stroke-opacity="${zeroLine ? t.baseOpacity : t.gridOpacity}"/>`
    out += `<text x="${left + plotW + 8 * s}" y="${Y(v) + fs * 0.35}" font-family="${t.font}" font-size="${fs * 0.9}" fill="${t.muted}"${t.mutedOpacity < 1 ? ` fill-opacity="${t.mutedOpacity}"` : ''}>${esc(fmt(v, decimals))}</text>`
  }
  out += `<line x1="${left}" x2="${left + plotW}" y1="${top + plotH}" y2="${top + plotH}" stroke="${t.fg}" stroke-opacity="0.5"/>`
  const every = Math.ceil(n / 6)
  data.x.forEach((lab, i) => {
    if (i % every && i !== n - 1) return
    out += `<text x="${X(i)}" y="${H - 8 * s}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" font-family="${t.font}" font-size="${fs}" fill="${t.muted}"${t.mutedOpacity < 1 ? ` fill-opacity="${t.mutedOpacity}"` : ''}>${esc(lab)}</text>`
  })
  // non-highlighted series first so the emphasised one sits on top
  const ordered = [...data.series].sort((a, b) => (a.highlight ? 1 : 0) - (b.highlight ? 1 : 0))
  for (const se of ordered) {
    const pts = se.values.map((v, i) => (v == null ? null : `${X(i).toFixed(1)},${Y(v).toFixed(1)}`)).filter(Boolean)
    const color = se.highlight ? t.hot : t.base
    const op = se.highlight ? '' : ` stroke-opacity="${Math.min(1, t.baseOpacity * 2)}"`
    out += `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}"${op} stroke-width="${(se.highlight ? 3 : 2) * s}" stroke-linejoin="round"${se.dashed ? ` stroke-dasharray="${6 * s} ${6 * s}"` : ''}/>`
    const lastI = se.values.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0).pop()
    const lv = se.values[lastI]
    if (se.highlight) out += `<circle cx="${X(lastI)}" cy="${Y(lv)}" r="${5 * s}" fill="${t.hot}"/>`
    out += `<text x="${X(lastI) + 10 * s}" y="${Y(lv) - 10 * s}" text-anchor="end" font-family="${t.labelFont}" font-size="${fs}" font-weight="600" fill="${se.highlight ? t.hot : t.fg}">${esc(se.name)} ${esc(fmt(lv, decimals) + unit)}</text>`
  }
  return out
}

const DRAW = { hbar, bar, line }

// Returns an <svg> string. `scale` multiplies type sizes (Instagram uses ~2.2).
export function chart(spec) {
  const t = THEMES[spec.theme || 'site']
  const W = spec.width ?? 700
  const H = spec.height ?? (spec.type === 'hbar' ? Math.max(120, spec.data.length * 54) : 300)
  const s = spec.scale ?? 1
  const draw = DRAW[spec.type]
  if (!draw) throw new Error(`Unknown chart type: ${spec.type}`)
  const aria = spec.aria || spec.title || 'Chart'
  const attrs = spec.theme === 'ink' ? '' : ` role="img" aria-label="${esc(aria)}"`
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"${attrs} xmlns="http://www.w3.org/2000/svg">${draw(spec, t, W, H, s)}</svg>`
}

// A complete <figure class="fig"> block to paste into a post's markdown.
export function figure({ title, subtitle, source, note, spec }) {
  const svg = chart({ ...spec, aria: spec.aria || `${title}. ${subtitle || ''}`.trim() })
    .replace(/ width="\d+" height="\d+"/, '')
  return [
    '<figure class="fig">',
    `<p class="fig-title">${esc(title)}</p>`,
    subtitle ? `<p class="fig-sub">${esc(subtitle)}</p>` : '',
    svg,
    note ? `<p class="fig-note">${esc(note)}</p>` : '',
    source ? `<figcaption>Source: ${esc(source)}</figcaption>` : '',
    '</figure>',
  ].filter(Boolean).join('\n')
}

// CLI: node scripts/charts/svg.mjs spec.json  -> prints a figure block
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync } = await import('node:fs')
  const input = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  const list = Array.isArray(input) ? input : [input]
  console.log(list.map(figure).join('\n\n'))
}
