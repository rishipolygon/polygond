// Polygon Intel export styling: colours, the mark and the wordmark, drawn on a
// canvas so the same art goes into PNG, Excel and PDF files.
import { FACETS } from '../lib/mark.js'

export const BRAND = {
  green: '#16a34a', greenDark: '#15803d', greenSoft: '#e8f6ed', mint: '#f4faf6',
  ink: '#0f1f17', text: '#33443a', muted: '#6b7a71', line: '#e2ebe5', grid: '#edf2ee',
  up: '#15803d', dn: '#dc2626',
  // categorical series colours (validated palette, light mode)
  series: ['#0f1f17', '#257de0', '#f47230', '#00b894'],
  font: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  site: 'polygond.com/intel',
  disclaimer: 'For information only. Not investment advice. Data from public sources; check the original source before you rely on it.',
}

export function drawMark(ctx, x, y, size, color = BRAND.green) {
  ctx.save()
  ctx.fillStyle = color
  for (const { points, opacity } of FACETS) {
    ctx.globalAlpha = opacity
    ctx.beginPath()
    points.forEach(([px, py], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, x + (px / 100) * size, y + (py / 100) * size))
    ctx.closePath(); ctx.fill()
  }
  ctx.restore()
}

// "◆ Polygon [Intel]" at height h (CSS px). Returns the width used.
export function drawWordmark(ctx, x, y, h) {
  drawMark(ctx, x, y, h)
  ctx.save()
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${h * 0.62}px ${BRAND.font}`
  ctx.fillStyle = BRAND.ink
  const tx = x + h * 1.22
  ctx.fillText('Polygon', tx, y + h / 2)
  const w1 = ctx.measureText('Polygon').width
  ctx.font = `700 ${h * 0.46}px ${BRAND.font}`
  const pw = ctx.measureText('Intel').width + h * 0.6, px = tx + w1 + h * 0.3
  ctx.fillStyle = BRAND.green
  roundRect(ctx, px, y + h * 0.16, pw, h * 0.68, h * 0.34); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillText('Intel', px + h * 0.3, y + h / 2 + 0.5)
  ctx.restore()
  return px + pw - x
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

export function canvas(w, h, scale = 2) {
  const c = document.createElement('canvas')
  c.width = w * scale; c.height = h * scale
  const ctx = c.getContext('2d')
  ctx.scale(scale, scale)
  return { c, ctx }
}

// The wordmark alone, as a PNG data URL (for Excel and PDF headers).
export function wordmarkPng(h = 36) {
  const probe = canvas(10, 10, 1).ctx
  const w = Math.ceil(drawWordmark(probe, 0, 0, h)) + 4
  const { c, ctx } = canvas(w, h, 3)
  drawWordmark(ctx, 0, 0, h)
  return { url: c.toDataURL('image/png'), w, h }
}

export async function fontsReady() {
  try { await document.fonts?.load(`600 16px ${BRAND.font}`); await document.fonts?.ready } catch { /* system font */ }
}
