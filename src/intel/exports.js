// Branded exports for Polygon Intel: Excel workbook, chart image, PDF report, CSV.
// A view builds one "spec"; each writer turns it into a file.
//
// spec = {
//   slug, title, sub, source: { name, url }, asOf,
//   stats: [[label, value, tone?]],          // headline numbers
//   text: [[heading, paragraph]],            // analysis, notes
//   chart: { unit, lines: [{ name, data: [[iso, v]], color?, width?, dash? }], band?: { up, lo } },
//   sheets: [{ name, title?, cols: [{ h, w?, num? }], rows: [[...]], note? }],
// }
import { BRAND, canvas, drawWordmark, roundRect, wordmarkPng, fontsReady } from './brand.js'
import { fmt } from './TermChart.jsx'
import { FORECASTS } from './forecasts.js'

const today = () => new Date().toISOString().slice(0, 10)
const long = (iso) => new Date((iso || today()) + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const fileName = (spec, ext) => `Polygon-Intel_${spec.slug}_${today()}.${ext}`

function save(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

// —— chart image ——
function niceStep(span, n) {
  const raw = span / n, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag
  return (f >= 5 ? 10 : f >= 2 ? 5 : f >= 1 ? 2 : 1) * mag
}
const T = (iso) => Date.parse(iso + 'T00:00:00Z')
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Draws the branded chart card. Returns the canvas.
// bare: only the legend, plot and source line (for PDF and Excel, which have their own header).
export async function chartCanvas(spec, { bare = false } = {}) {
  await fontsReady()
  const W = 1600, CUT = bare ? 290 : 0, H = 960
  const { c, ctx } = canvas(W, H - CUT, 2)
  ctx.translate(0, -CUT)
  const F = BRAND.font
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H)
  if (!bare) {
  ctx.fillStyle = BRAND.green; ctx.fillRect(0, 0, W, 8)

  // header
  drawWordmark(ctx, 64, 44, 40)
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'
  ctx.font = `500 18px ${F}`; ctx.fillStyle = BRAND.muted
  ctx.fillText(`${BRAND.site}  ·  ${long(spec.asOf)}`, W - 64, 64)
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = BRAND.ink; ctx.font = `600 38px ${F}`
  ctx.fillText(spec.title, 64, 150)
  ctx.fillStyle = BRAND.muted; ctx.font = `400 20px ${F}`
  ctx.fillText(spec.sub || '', 64, 184)

  // stat chips
  { let x = 64
  for (const [label, value, tone] of (spec.stats || []).slice(0, 6)) {
    ctx.font = `700 24px ${F}`; const vw = ctx.measureText(value).width
    ctx.font = `500 15px ${F}`; const lw = ctx.measureText(label).width
    const w = Math.max(vw, lw) + 40
    if (x + w > W - 64) break
    ctx.fillStyle = BRAND.mint; roundRect(ctx, x, 214, w, 74, 14); ctx.fill()
    ctx.fillStyle = BRAND.muted; ctx.fillText(label, x + 20, 242)
    ctx.font = `700 24px ${F}`; ctx.fillStyle = tone === 'up' ? BRAND.up : tone === 'dn' ? BRAND.dn : BRAND.ink
    ctx.fillText(value, x + 20, 274)
    x += w + 12
  }
  }
  }

  // plot
  const ch = spec.chart
  const P = { l: 64, r: W - 150, t: 360, b: H - 120 }
  const lines = ch.lines.filter((l) => l.data?.length)
  const all = lines.flatMap((l) => l.data.map((d) => d[1])).concat(ch.band ? [...ch.band.up, ...ch.band.lo].map((d) => d[1]) : []).filter((v) => v != null && isFinite(v))
  const t0 = Math.min(...lines.map((l) => T(l.data[0][0]))), t1 = Math.max(...lines.map((l) => T(l.data.at(-1)[0])))
  let lo = Math.min(...all), hi = Math.max(...all)
  const step = niceStep(hi - lo || Math.abs(hi) || 1, 5)
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step
  const X = (t) => P.l + ((t - t0) / Math.max(1, t1 - t0)) * (P.r - P.l)
  const Y = (v) => P.b - ((v - lo) / (hi - lo || 1)) * (P.b - P.t)

  // legend
  let x = 64
  ctx.font = `500 17px ${F}`
  lines.forEach((l, i) => {
    const col = l.color || BRAND.series[i % BRAND.series.length]
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash(l.dash || [])
    ctx.beginPath(); ctx.moveTo(x, 326); ctx.lineTo(x + 22, 326); ctx.stroke(); ctx.setLineDash([])
    ctx.fillStyle = BRAND.text; ctx.fillText(l.name, x + 30, 332)
    x += ctx.measureText(l.name).width + 58
  })
  if (ch.band) { ctx.fillStyle = 'rgba(15,31,23,0.08)'; ctx.fillRect(x, 318, 22, 16); ctx.fillStyle = BRAND.text; ctx.fillText(ch.band.name || 'Band', x + 30, 332) }

  // grid and y labels
  ctx.font = `500 16px ${F}`; ctx.textBaseline = 'middle'
  for (let v = lo; v <= hi + step / 2; v += step) {
    ctx.strokeStyle = BRAND.grid; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(P.l, Y(v)); ctx.lineTo(P.r, Y(v)); ctx.stroke()
    ctx.fillStyle = BRAND.muted; ctx.fillText(fmt(+v.toFixed(8), ch.unit), P.r + 14, Y(v))
  }
  // x labels
  const months = (t1 - t0) / (864e5 * 30.4)
  const stepM = [1, 2, 3, 6, 12, 24, 60].find((s) => months / s <= 8) || 120
  const d = new Date(t0); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1)
  while (d.getUTCMonth() % stepM) d.setUTCMonth(d.getUTCMonth() + 1)
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'
  while (d.getTime() <= t1) {
    const m = d.getUTCMonth(), px = X(d.getTime())
    ctx.strokeStyle = BRAND.line; ctx.beginPath(); ctx.moveTo(px, P.b); ctx.lineTo(px, P.b + 6); ctx.stroke()
    ctx.fillStyle = BRAND.muted; ctx.fillText(m === 0 || stepM >= 12 ? String(d.getUTCFullYear()) : `${MON[m]} ${String(d.getUTCFullYear()).slice(2)}`, px, P.b + 12)
    d.setUTCMonth(m + stepM)
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.strokeStyle = BRAND.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P.l, P.b); ctx.lineTo(P.r, P.b); ctx.stroke()

  // band
  if (ch.band) {
    const up = ch.band.up.filter((p) => p[1] != null), lo2 = ch.band.lo.filter((p) => p[1] != null)
    ctx.fillStyle = 'rgba(15,31,23,0.07)'; ctx.beginPath()
    up.forEach(([t, v], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, X(T(t)), Y(v)))
    ;[...lo2].reverse().forEach(([t, v]) => ctx.lineTo(X(T(t)), Y(v)))
    ctx.closePath(); ctx.fill()
  }
  // area under the main line
  const main = lines[0]
  if (!ch.band) {
    const g = ctx.createLinearGradient(0, P.t, 0, P.b)
    g.addColorStop(0, 'rgba(22,163,74,0.16)'); g.addColorStop(1, 'rgba(22,163,74,0)')
    ctx.fillStyle = g; ctx.beginPath()
    main.data.forEach(([t, v], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, X(T(t)), Y(v)))
    ctx.lineTo(X(T(main.data.at(-1)[0])), P.b); ctx.lineTo(X(T(main.data[0][0])), P.b); ctx.closePath(); ctx.fill()
  }
  // lines, the main one last so it sits on top
  ;[...lines.slice(1), main].forEach((l) => {
    const i = lines.indexOf(l)
    ctx.strokeStyle = l.color || (i === 0 && !ch.band ? BRAND.green : BRAND.series[i % BRAND.series.length])
    ctx.lineWidth = l.width || (i === 0 ? 3 : 2); ctx.lineJoin = 'round'; ctx.setLineDash(l.dash || [])
    ctx.beginPath(); let on = false
    for (const [t, v] of l.data) { if (v == null) { on = false; continue } const px = X(T(t)), py = Y(v); on ? ctx.lineTo(px, py) : ctx.moveTo(px, py); on = true }
    ctx.stroke(); ctx.setLineDash([])
  })
  // last value tag
  const lv = main.data.at(-1)
  const tag = fmt(lv[1], ch.unit)
  ctx.font = `700 16px ${F}`
  const tw = ctx.measureText(tag).width + 20
  ctx.fillStyle = BRAND.green; roundRect(ctx, P.r + 6, Y(lv[1]) - 15, tw, 30, 15); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(tag, P.r + 16, Y(lv[1]) + 1)
  ctx.textBaseline = 'alphabetic'

  // footer
  ctx.strokeStyle = BRAND.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(64, H - 62); ctx.lineTo(W - 64, H - 62); ctx.stroke()
  ctx.font = `500 16px ${F}`; ctx.fillStyle = BRAND.muted
  ctx.fillText(spec.source ? `Source: ${spec.source.name}` : '', 64, H - 30)
  ctx.textAlign = 'right'; ctx.fillText('Not investment advice  ·  polygond.com/intel', W - 64, H - 30)
  return c
}

async function writePng(spec) {
  const c = await chartCanvas(spec)
  await new Promise((r) => c.toBlob((b) => { save(b, fileName(spec, 'png')); r() }, 'image/png'))
}

// —— Excel ——
const hex = (h) => 'FF' + h.replace('#', '').toUpperCase()
async function writeXlsx(spec) {
  const { default: ExcelJS } = await import('exceljs')
  await fontsReady()
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Polygon Intel'; wb.company = 'Polygon Digital'; wb.title = spec.title; wb.created = new Date()
  const logo = wordmarkPng(36)
  const logoId = wb.addImage({ base64: logo.url, extension: 'png' })
  const font = { name: 'Calibri', color: { argb: hex(BRAND.ink) } }
  const border = { bottom: { style: 'thin', color: { argb: hex(BRAND.line) } } }

  // banner: wordmark, title, subtitle, as-of line
  const banner = (ws, title, span) => {
    ws.getRow(1).height = 34
    ws.addImage(logoId, { tl: { col: 0.15, row: 0.2 }, ext: { width: logo.w, height: logo.h } })
    ws.mergeCells(2, 1, 2, span); ws.mergeCells(3, 1, 3, span); ws.mergeCells(4, 1, 4, span)
    Object.assign(ws.getCell('A2'), { value: title, font: { ...font, size: 16, bold: true } })
    Object.assign(ws.getCell('A3'), { value: spec.sub || '', font: { ...font, size: 11, color: { argb: hex(BRAND.muted) } } })
    Object.assign(ws.getCell('A4'), {
      value: `Exported ${long(today())}${spec.asOf ? ` · data to ${long(spec.asOf)}` : ''}${spec.source ? ` · Source: ${spec.source.name}` : ''}`,
      font: { ...font, size: 9, italic: true, color: { argb: hex(BRAND.muted) } },
    })
    for (let r = 1; r <= 4; r++) for (let c = 1; c <= span; c++) ws.getCell(r, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hex(BRAND.mint) } }
    for (let c = 1; c <= span; c++) ws.getCell(4, c).border = { bottom: { style: 'medium', color: { argb: hex(BRAND.green) } } }
    ws.getRow(2).height = 24
  }
  const footer = (ws, row, span, note) => {
    const lines = [note, BRAND.disclaimer, `${BRAND.site} · © Polygon Digital`].filter(Boolean)
    lines.forEach((t, i) => {
      const r = row + 1 + i
      ws.mergeCells(r, 1, r, span)
      Object.assign(ws.getCell(r, 1), { value: t, font: { ...font, size: 9, italic: i > 0, color: { argb: hex(BRAND.muted) } }, alignment: { wrapText: true, vertical: 'top' } })
      ws.getRow(r).height = t.length > span * 14 ? 28 : 16
    })
  }
  const setup = (ws) => {
    ws.properties.tabColor = { argb: hex(BRAND.green) }
    ws.properties.defaultRowHeight = 18
    ws.views = [{ state: 'frozen', ySplit: 5, showGridLines: false }]
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 } }
    ws.headerFooter = { oddHeader: '&L&"Calibri,Bold"&10Polygon Intel&R&9&K6B7A71' + spec.title.replace(/&/g, '&&'), oddFooter: '&L&8&K6B7A71Not investment advice · polygond.com/intel&R&8Page &P of &N' }
  }

  // summary sheet when there are stats or text
  if (spec.stats?.length || spec.text?.length) {
    const ws = wb.addWorksheet('Summary'); setup(ws)
    ws.columns = [{ width: 26 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }]
    banner(ws, spec.title, 5)
    let r = 6
    for (const [label, value, tone] of spec.stats || []) {
      Object.assign(ws.getCell(r, 1), { value: label, font: { ...font, color: { argb: hex(BRAND.muted) } }, border })
      ws.mergeCells(r, 2, r, 5)
      Object.assign(ws.getCell(r, 2), { value, font: { ...font, bold: true, color: { argb: hex(tone === 'up' ? BRAND.up : tone === 'dn' ? BRAND.dn : BRAND.ink) } }, border })
      r++
    }
    for (const [h, p] of spec.text || []) {
      r++
      Object.assign(ws.getCell(r, 1), { value: h, font: { ...font, bold: true, size: 12, color: { argb: hex(BRAND.greenDark) } } }); r++
      ws.mergeCells(r, 1, r, 5)
      Object.assign(ws.getCell(r, 1), { value: p, font: { ...font, size: 11 }, alignment: { wrapText: true, vertical: 'top' } })
      ws.getRow(r).height = Math.max(18, Math.ceil(p.length / 95) * 16); r++
    }
    footer(ws, r + 1, 5)
  }

  // chart sheet
  if (spec.chart) {
    const ws = wb.addWorksheet('Chart'); setup(ws)
    ws.columns = Array.from({ length: 12 }, () => ({ width: 12 }))
    banner(ws, spec.title, 12)
    const c = await chartCanvas(spec, { bare: true })
    const id = wb.addImage({ base64: c.toDataURL('image/png'), extension: 'png' })
    ws.addImage(id, { tl: { col: 0.2, row: 5.4 }, ext: { width: 960, height: Math.round(960 * c.height / c.width) } })
    footer(ws, 36, 12)
  }

  // data sheets
  for (const sh of spec.sheets || []) {
    const ws = wb.addWorksheet(sh.name.slice(0, 31)); setup(ws)
    const span = sh.cols.length
    ws.columns = [...sh.cols.map((c) => ({ width: c.w || Math.max(12, c.h.length + 4) })), ...Array.from({ length: Math.max(0, 4 - span) }, () => ({ width: 18 }))]
    banner(ws, sh.title || spec.title, Math.max(span, 4))
    const head = ws.getRow(5)
    sh.cols.forEach((c, i) => {
      Object.assign(head.getCell(i + 1), {
        value: c.h, font: { ...font, bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: hex(BRAND.green) } },
        alignment: { vertical: 'middle', horizontal: c.num ? 'right' : 'left', wrapText: true },
      })
    })
    head.height = 22
    sh.rows.forEach((row, ri) => {
      const r = ws.getRow(6 + ri)
      row.forEach((v, ci) => {
        const col = sh.cols[ci], cell = r.getCell(ci + 1)
        cell.value = col.date && typeof v === 'string' ? new Date(v + 'T00:00:00Z') : v
        if (col.date) cell.numFmt = 'yyyy-mm-dd'
        else if (col.num) cell.numFmt = col.num
        cell.font = { ...font, size: 10, bold: ci === 0 && !col.date }
        cell.border = border
        if (ri % 2) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hex(BRAND.mint) } }
        if (col.wrap) cell.alignment = { wrapText: true, vertical: 'top' }
        if (col.tone) { const t = col.tone(v, row); if (t) cell.font = { ...cell.font, color: { argb: hex(t === 'up' ? BRAND.up : BRAND.dn) }, bold: true } }
      })
    })
    if (sh.rows.length) ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5 + sh.rows.length, column: span } }
    footer(ws, 6 + sh.rows.length, Math.max(span, 4), sh.note)
  }

  const buf = await wb.xlsx.writeBuffer()
  save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName(spec, 'xlsx'))
}

// —— PDF ——
// The built-in PDF fonts cover Latin-1 only, so swap the few symbols we use.
const latin = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/−/g, '-').replace(/σ/g, 'sd').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/[^\x00-\xff]/g, '')
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

async function writePdf(spec) {
  const { jsPDF } = await import('jspdf')
  await fontsReady()
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 44
  const logo = wordmarkPng(36)
  let y = 0

  const head = () => {
    doc.setFillColor(...rgb(BRAND.green)); doc.rect(0, 0, W, 5, 'F')
    doc.addImage(logo.url, 'PNG', M, 22, logo.w * 0.62, logo.h * 0.62)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...rgb(BRAND.muted))
    doc.text(latin(`${BRAND.site}  ·  Exported ${long(today())}`), W - M, 36, { align: 'right' })
    doc.setDrawColor(...rgb(BRAND.line)); doc.setLineWidth(0.8); doc.line(M, 54, W - M, 54)
    y = 78
  }
  const room = (h) => { if (y + h > H - 60) { doc.addPage(); head() } }
  const para = (t, size = 10, color = BRAND.text, style = 'normal') => {
    doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...rgb(color))
    const lines = doc.splitTextToSize(latin(t), W - 2 * M)
    for (const l of lines) { room(size * 1.45); doc.text(l, M, y); y += size * 1.45 }
  }
  const h2 = (t) => { room(48); y += 24; doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(...rgb(BRAND.greenDark)); doc.text(latin(t), M, y); y += 16 }

  head()
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(...rgb(BRAND.ink))
  doc.text(latin(spec.title), M, y); y += 18
  if (spec.sub) para(spec.sub, 10, BRAND.muted)
  if (spec.asOf || spec.source) para(`${spec.asOf ? `Data to ${long(spec.asOf)}` : ''}${spec.asOf && spec.source ? '  ·  ' : ''}${spec.source ? `Source: ${spec.source.name}` : ''}`, 8.5, BRAND.muted)
  y += 6

  // stat tiles
  if (spec.stats?.length) {
    const n = Math.min(4, spec.stats.length), gap = 8, tw = (W - 2 * M - gap * (n - 1)) / n
    spec.stats.forEach(([label, value, tone], i) => {
      if (i % n === 0) { if (i) y += 50; room(46) }
      const x = M + (i % n) * (tw + gap)
      doc.setFillColor(...rgb(BRAND.mint)); doc.roundedRect(x, y, tw, 42, 6, 6, 'F')
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...rgb(BRAND.muted)); doc.text(latin(label), x + 10, y + 15)
      doc.setFont('helvetica', 'bold'); doc.setTextColor(...rgb(tone === 'up' ? BRAND.up : tone === 'dn' ? BRAND.dn : BRAND.ink))
      let fs = 12.5; doc.setFontSize(fs)
      while (fs > 7.5 && doc.getTextWidth(latin(value)) > tw - 18) doc.setFontSize((fs -= 0.5))
      doc.text(latin(value), x + 10, y + 32)
    })
    y += 58
  }

  if (spec.chart) {
    const c = await chartCanvas(spec, { bare: true })
    const iw = W - 2 * M, ih = iw * (c.height / c.width)
    room(ih); doc.addImage(c.toDataURL('image/png'), 'PNG', M, y, iw, ih, undefined, 'FAST'); y += ih + 8
  }

  for (const [h, p] of spec.text || []) { h2(h); para(p) }

  // tables (PDF shows at most 40 rows a table; the Excel file has everything)
  for (const sh of spec.sheets || []) {
    if (sh.pdf === false) continue
    h2(sh.title || sh.name)
    const cols = sh.cols, tw = W - 2 * M
    const weights = cols.map((c) => c.pw || (c.wrap ? 3 : 1)), sum = weights.reduce((a, b) => a + b, 0)
    const cw = weights.map((w) => (w / sum) * tw)
    const rowH = (cells) => Math.max(18, ...cells.map((t, i) => doc.splitTextToSize(t, cw[i] - 10).length * 10 + 8))
    const header = () => {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8)
      const cells = cols.map((c) => latin(c.h)); const hh = rowH(cells)
      room(hh + 18)
      doc.setFillColor(...rgb(BRAND.green)); doc.rect(M, y, tw, hh, 'F'); doc.setTextColor(255, 255, 255)
      let x = M; cells.forEach((t, i) => { doc.text(doc.splitTextToSize(t, cw[i] - 10), cols[i].num ? x + cw[i] - 5 : x + 5, y + 12, { align: cols[i].num ? 'right' : 'left' }); x += cw[i] })
      y += hh
    }
    header()
    const rows = sh.rows.length > 40 ? sh.rows.slice(-40) : sh.rows
    rows.forEach((row, ri) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8)
      const cells = row.map((v, i) => latin(cols[i].show ? cols[i].show(v) : v == null ? '-' : typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: cols[i].dp ?? 2, minimumFractionDigits: cols[i].dp ?? 0 }) : String(v)))
      const hh = rowH(cells)
      if (y + hh > H - 60) { doc.addPage(); head(); header() }
      if (ri % 2) { doc.setFillColor(...rgb(BRAND.mint)); doc.rect(M, y, tw, hh, 'F') }
      let x = M
      cells.forEach((t, i) => {
        const tone = cols[i].tone?.(row[i], row)
        doc.setFont('helvetica', i === 0 || tone ? 'bold' : 'normal')
        doc.setTextColor(...rgb(tone === 'up' ? BRAND.up : tone === 'dn' ? BRAND.dn : BRAND.ink))
        doc.text(doc.splitTextToSize(t, cw[i] - 10), cols[i].num ? x + cw[i] - 5 : x + 5, y + 12, { align: cols[i].num ? 'right' : 'left' })
        x += cw[i]
      })
      y += hh
      doc.setDrawColor(...rgb(BRAND.line)); doc.setLineWidth(0.5); doc.line(M, y, M + tw, y)
    })
    if (sh.rows.length > 40) { y += 13; para(`Latest 40 of ${sh.rows.length} rows. The Excel export has the full history.`, 8, BRAND.muted, 'italic'); y -= 13 }
    if (sh.note) { y += 13; para(sh.note, 8, BRAND.muted) }
  }

  // footer on every page
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setDrawColor(...rgb(BRAND.line)); doc.setLineWidth(0.6); doc.line(M, H - 42, W - M, H - 42)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...rgb(BRAND.muted))
    doc.text(latin(BRAND.disclaimer), M, H - 28, { maxWidth: W - 2 * M - 70 })
    doc.text(`Page ${i} of ${pages}`, W - M, H - 28, { align: 'right' })
  }
  doc.save(fileName(spec, 'pdf'))
}

// —— CSV (raw, for other tools) ——
function writeCsv(spec) {
  const sh = spec.sheets[0]
  const q = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)
  const body = [sh.cols.map((c) => q(c.h)).join(','), ...sh.rows.map((r) => r.map(q).join(','))].join('\n') + '\n'
  save(new Blob([body], { type: 'text/csv' }), fileName(spec, 'csv'))
}

export const WRITERS = { xlsx: writeXlsx, png: writePng, pdf: writePdf, csv: writeCsv }

// —— view specs ——
const numFmt = (unit) => (unit === 'kb/d' ? '#,##0' : /per/.test(unit || '') ? '0.0000' : unit === 'index' ? '0.0' : '#,##0.00')
const signTone = (v) => (v == null ? null : v > 0 ? 'up' : v < 0 ? 'dn' : null)

// Markets: one series
export function seriesExport({ s, meta, stats, q }) {
  const u = s.unit
  return {
    slug: meta.id, title: meta.name, sub: `${meta.code} · ${u} · ${s.freq}`, source: s.source, asOf: q?.last?.[0],
    stats: [
      ['Last', `${fmt(q.last[1], u)} ${u}`],
      ['Change', `${q.chg >= 0 ? '+' : ''}${fmt(q.chg, u)}${q.chgPct != null ? ` (${q.chgPct >= 0 ? '+' : ''}${q.chgPct.toFixed(1)}%)` : ''}`, signTone(q.chg)],
      ['52-week high', fmt(stats.hi, u)], ['52-week low', fmt(stats.lo, u)],
      ['52-week average', fmt(stats.avg, u)], ['1-year change', `${stats.y1 >= 0 ? '+' : ''}${fmt(stats.y1, u)}`, signTone(stats.y1)],
    ],
    chart: { unit: u, lines: [{ name: meta.name, data: s.data.slice(-Math.min(s.data.length, s.freq === 'daily' ? 520 : 120)) }] },
    sheets: [{
      name: 'Data', title: `${meta.name}, full history`,
      cols: [{ h: 'Date', w: 14, date: true }, { h: `${meta.name} (${u})`, w: 26, num: numFmt(u) }],
      rows: s.data.map(([d, v]) => [d, v]),
      note: s.source ? `Source: ${s.source.name}, ${s.source.url}` : null,
    }],
  }
}

// Technicals: summary, chart with averages and bands, indicators, strategies, data
export function technicalsExport({ a, sel, s }) {
  const u = s.unit, ch = a.chart, f = (v) => fmt(v, u)
  const keep = Math.min(ch.dates.length, a.p.yr + 10)
  const cut = (arr) => ch.dates.slice(-keep).map((d, i) => [d, arr.slice(-keep)[i]])
  const pct = (v) => (v == null ? null : v / 100)
  return {
    slug: `${sel.id}-technicals`, title: `${sel.name}: technical analysis`, sub: `${a.freq} closes · ${a.p.fast}/${a.p.mid}/${a.p.slow}-${a.p.unit} averages · Bollinger ${a.p.bb}, 2 sd`,
    source: s.source, asOf: a.date,
    stats: [
      ['Verdict', `${a.verdict} (score ${a.score >= 0 ? '+' : ''}${a.score.toFixed(2)})`, a.score > 0.15 ? 'up' : a.score < -0.15 ? 'dn' : null],
      ['Last', `${f(a.last)} ${u}`], ['Strategies', `${a.bulls} bullish · ${a.bears} bearish`],
      ['Support 1 / 2', `${f(a.levels.s1)} / ${f(a.levels.s2)}`], ['Resistance 1 / 2', `${f(a.levels.r1)} / ${f(a.levels.r2)}`],
      ['1-month range (1 sd)', `${f(a.range[0])} to ${f(a.range[1])}`],
    ],
    text: [['Analysis', a.summary], ['Outlook', a.outlook]],
    chart: {
      unit: u,
      lines: [
        { name: 'Close', data: cut(ch.x), color: BRAND.ink, width: 2.6 },
        { name: `SMA ${a.p.fast}`, data: cut(ch.fast), color: BRAND.series[1] },
        { name: `SMA ${a.p.mid}`, data: cut(ch.mid), color: BRAND.series[2] },
        { name: `SMA ${a.p.slow}`, data: cut(ch.slow), color: BRAND.series[3] },
      ],
      band: { name: `Bollinger ${a.p.bb}`, up: cut(ch.bbUp), lo: cut(ch.bbLo) },
    },
    sheets: [
      { name: 'Indicators', title: 'Indicators', cols: [{ h: 'Indicator', w: 20 }, { h: 'Reading', w: 16 }, { h: 'Read', w: 28 }],
        rows: a.indicators.map((x) => [x.k, x.v, x.note]) },
      { name: 'Strategies', title: 'Strategies: today\'s signal and backtest', note: 'Backtest on this series, no costs. Past results do not predict future results.',
        cols: [
          { h: 'Family', w: 16, pw: 1.5 }, { h: 'Strategy', w: 24, pw: 1.6 }, { h: 'Signal', w: 11, tone: (v) => (v === 'Bullish' ? 'up' : v === 'Bearish' ? 'dn' : null) },
          { h: 'Why', w: 60, wrap: true, pw: 4 },
          { h: a.level ? `Return (${u})` : 'Return', w: 12, num: a.level ? '0.00' : '0.0%', tone: signTone, show: (v) => (v == null ? '-' : a.level ? v.toFixed(2) : `${(v * 100).toFixed(1)}%`) },
          { h: a.level ? `Hold (${u})` : 'Buy and hold', w: 13, num: a.level ? '0.00' : '0.0%', show: (v) => (v == null ? '-' : a.level ? v.toFixed(2) : `${(v * 100).toFixed(1)}%`) },
          { h: 'Trades', w: 9, num: '0', dp: 0 },
        ],
        rows: a.strategies.map((x) => [x.family, x.name, x.label, x.why, a.level ? x.bt.ret : pct(x.bt.ret), a.level ? x.bt.hold : pct(x.bt.hold), x.bt.trades]) },
      { name: 'Data', title: 'Price and indicator history', pdf: false,
        cols: [{ h: 'Date', w: 13, date: true }, ...[['Close', ch.x], [`SMA ${a.p.fast}`, ch.fast], [`SMA ${a.p.mid}`, ch.mid], [`SMA ${a.p.slow}`, ch.slow], ['Bollinger upper', ch.bbUp], ['Bollinger lower', ch.bbLo], [`RSI ${a.p.rsi}`, ch.rsi], ['MACD', ch.macd], ['MACD signal', ch.macdSig], ['MACD histogram', ch.macdHist]].map(([h]) => ({ h, w: 14, num: /RSI/.test(h) ? '0.0' : /MACD/.test(h) ? '0.000' : numFmt(u) }))],
        rows: ch.dates.map((d, i) => [d, ch.x[i], ch.fast[i], ch.mid[i], ch.slow[i], ch.bbUp[i], ch.bbLo[i], ch.rsi[i], ch.macd[i], ch.macdSig[i], ch.macdHist[i]].map((v) => (typeof v === 'number' ? +v.toFixed(6) : v ?? null))) },
    ],
  }
}

// Outlook: forecasts, futures curves, positioning, CMAs
export function outlookExport(data) {
  const F = FORECASTS, [y1, y2] = F.years
  const last = (id) => data.series[id]?.data?.at(-1)?.[1] ?? null
  const sheets = [{
    name: 'Price forecasts', title: 'Price forecasts: crude oil and natural gas, annual averages',
    note: `${F.sources.eia.full}, ${F.sources.eia.edition}; ${F.sources.wb.full}, ${F.sources.wb.edition}. Forecasts, not our view.`,
    cols: [{ h: 'Price', w: 16 }, { h: 'Unit', w: 12 }, { h: 'Last', w: 10, num: '0.00' }, { h: 'NYMEX M4', w: 11, num: '0.00' }, { h: `EIA ${y1}`, w: 10, num: '0.00' }, { h: `EIA ${y2}`, w: 10, num: '0.00' }, { h: `World Bank ${y1}`, w: 14, num: '0.00' }, { h: `World Bank ${y2}`, w: 14, num: '0.00' }],
    rows: F.rows.map((r) => [r.name, r.unit, last(r.id), r.fut ? data.futures?.[r.fut]?.curve?.[0]?.prices?.[3] ?? null : null, r.eia[y1] ?? null, r.eia[y2] ?? null, r.wb?.[y1] ?? null, r.wb?.[y2] ?? null]),
  }, {
    name: 'Brent path 2027', title: F.path.name, cols: [{ h: 'Quarter', w: 12 }, { h: `Brent (${F.path.unit})`, w: 16, num: '0.00' }],
    rows: F.path.q.map(([q, v]) => [q, v]),
  }]
  for (const k of ['wti', 'ng']) {
    const f = data.futures?.[k]; if (!f) continue
    sheets.push({ name: `${k.toUpperCase()} curve`, title: `${f.name}, contracts 1-4 (${f.unit})`, cols: [{ h: 'Snapshot', w: 16 }, { h: 'Date', w: 13, date: true }, ...[1, 2, 3, 4].map((i) => ({ h: `M${i}`, w: 10, num: '0.00' }))],
      rows: f.curve.map((c) => [c.label, c.date, ...c.prices]), note: f.source ? `Source: ${f.source.name}` : null })
  }
  if (data.cot?.markets?.length) {
    sheets.push({ name: 'Positioning', title: `CFTC positioning, week to ${long(data.cot.markets[0].date)}`,
      note: 'Contracts. Commodities: managed money. Financial futures: leveraged funds. Percentile over three years (0 = most short).',
      cols: [{ h: 'Market', w: 22 }, { h: 'Group', w: 16 }, { h: 'Net', w: 12, num: '#,##0', dp: 0, tone: signTone }, { h: 'Week change', w: 12, num: '#,##0', dp: 0, tone: signTone }, { h: '% of OI', w: 10, num: '0.0' }, { h: '3-year pctile', w: 12, num: '0', dp: 0 }],
      rows: data.cot.markets.map((m) => [m.name, m.who, m.net, m.chg, m.netPctOi, m.pctile]) })
  }
  return {
    slug: 'outlook', title: 'Outlook: forecasts, curves and positioning', sub: 'Agency price forecasts, NYMEX futures curves and CFTC positioning',
    asOf: data.generated?.slice(0, 10),
    stats: F.rows.map((r) => [`${r.name}, EIA ${y2}`, `$${r.eia[y2].toFixed(2)} ${r.unit.replace('US$/', '/')}`]),
    sheets,
  }
}

// WTI CMA: current month by day, forward months, strips, history
export function cmaExport(m) {
  const c = m.current, fx = m.fx, cadOf = (v) => (v == null || fx == null ? null : +(v * fx).toFixed(4))
  const sheets = [
    { name: `${c.label} by day`, title: `WTI CMA, ${c.label}: daily prices`, note: `Roll after ${c.roll}: ${c.leg1} for ${c.n1} days, ${c.leg2} for ${c.n2} days. Equal weight per NYMEX trading day.`,
      cols: [{ h: 'Day', w: 7, num: '0', dp: 0 }, { h: 'Date', w: 13, date: true }, { h: 'Contract', w: 11 }, { h: 'US$/bbl', w: 11, num: '0.00' }, { h: 'C$/bbl', w: 11, num: '0.00' }, { h: 'Status', w: 18 }],
      rows: c.rows.map((r, i) => [i + 1, r.date, r.leg === 1 ? c.leg1 : c.leg2, r.usd, cadOf(r.usd), r.actual ? 'Settled' : r.flat ? 'Projected (flat)' : 'Projected']) },
  ]
  if (m.forward.length) sheets.push({ name: 'Forward months', title: 'Forward CMA by production month', note: 'CMA(M) = (CL[M+1] x n1 + CL[M+2] x n2) / (n1 + n2).',
    cols: [{ h: 'Month', w: 12 }, { h: 'Leg 1', w: 9 }, { h: 'Leg 1 US$', w: 10, num: '0.00' }, { h: 'Leg 2', w: 9 }, { h: 'Leg 2 US$', w: 10, num: '0.00' }, { h: 'n1', w: 6, num: '0', dp: 0 }, { h: 'n2', w: 6, num: '0', dp: 0 }, { h: 'CMA US$', w: 11, num: '0.00' }, { h: 'CMA C$', w: 11, num: '0.00' }],
    rows: m.forward.map((f) => [f.label, f.leg1, f.p1, f.leg2, f.p2, f.n1, f.n2, f.usd, cadOf(f.usd)]) })
  if (m.strips.length) sheets.push({ name: 'Strips', title: 'Strip averages', cols: [{ h: 'Period', w: 12 }, { h: 'US$/bbl', w: 11, num: '0.00' }, { h: 'C$/bbl', w: 11, num: '0.00' }, { h: 'Months', w: 8, num: '0', dp: 0 }],
    rows: m.strips.map((s) => [s.period, s.usd, cadOf(s.usd), s.months]) })
  sheets.push({ name: 'Monthly history', title: 'Final calendar month averages', cols: [{ h: 'Month', w: 12 }, { h: 'US$/bbl', w: 11, num: '0.00' }, { h: 'C$/bbl', w: 11, num: '0.00' }, { h: 'USD/CAD', w: 10, num: '0.0000', dp: 4 }, { h: 'Days', w: 7, num: '0', dp: 0 }],
    rows: [...m.history].reverse().map((h) => [h.label, h.usd, h.cad, h.fx, h.days]) })
  return {
    slug: `wti-cma-${c.ym[0]}-${String(c.ym[1]).padStart(2, '0')}`, title: `WTI calendar month average, ${c.label}`,
    sub: `NYMEX prompt settles, equal weight per trading day${m.estimate ? ' (estimate from Cushing spot until the futures feed loads)' : ''}`,
    source: m.source, asOf: m.asOf,
    stats: [
      [`Projected ${c.label} CMA`, `US$${c.projected.toFixed(2)}${fx ? ` / C$${(c.projected * fx).toFixed(2)}` : ''}`],
      ['Month to date', c.mtd == null ? '-' : `US$${c.mtd.toFixed(2)} (${c.settledDays} of ${c.days} days)`],
      ...(m.history.length ? [[`${m.history.at(-1).label} final`, `US$${m.history.at(-1).usd.toFixed(2)}`]] : []),
      ['Prompt roll', `${c.leg1} to ${c.leg2} (${c.n1}:${c.n2} days)`],
      ...(fx ? [['USD/CAD', fx.toFixed(4)]] : []),
    ],
    sheets,
  }
}
