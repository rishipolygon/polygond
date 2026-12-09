// Pictures of what is on screen: a card (or a whole view) captured from the page
// and framed with the Polygon Intel header and footer, as a PNG.
import { BRAND, canvas, drawWordmark, fontsReady } from './brand.js'

let fontCss = null // the embedded web fonts, worked out once per page load

// Leave the export buttons and anything marked data-noexport out of the picture
const keep = (el) => !(el.classList?.contains('iv-exp') || el.dataset?.noexport != null)
const solid = (c) => (!c || c === 'transparent' || /rgba\([^)]*,\s*0(\.\d+)?\)$/.test(c) ? null : c)

const SVG_PROPS = ['stop-color', 'stop-opacity', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-family', 'font-weight', 'text-anchor', 'dominant-baseline', 'visibility', 'display']
function pinSvgStyles(node) {
  const saved = []
  for (const el of node.querySelectorAll('svg, svg *')) {
    const cs = getComputedStyle(el)
    saved.push([el, el.getAttribute('style')])
    for (const p of SVG_PROPS) {
      let v = cs.getPropertyValue(p)
      if (!v) continue
      // a gradient fill comes back as url("https://…/page#id"): leave the element's own attribute to say it
      if (v.startsWith('url(')) continue
      el.style.setProperty(p, v)
    }
  }
  return () => { for (const [el, st] of saved) st == null ? el.removeAttribute('style') : el.setAttribute('style', st) }
}

// node: a DOM element. Returns a canvas at 2x.
export async function snapCanvas(node, { source } = {}) {
  const { toCanvas, getFontEmbedCSS } = await import('html-to-image')
  await fontsReady()
  const dark = document.documentElement.dataset.theme === 'dark'
  const bg = solid(getComputedStyle(node).backgroundColor) || (dark ? '#0a0f0c' : '#ffffff')
  if (fontCss == null) { try { fontCss = await getFontEmbedCSS(node) } catch { fontCss = '' } }
  // SVG charts are styled by class; the capture drops those styles, so pin them inline for the moment of capture
  const restore = pinSvgStyles(node)
  let shot
  try {
    shot = await toCanvas(node, {
      pixelRatio: 2, backgroundColor: bg, filter: keep, fontEmbedCSS: fontCss || undefined,
      style: { margin: '0', transform: 'none', animation: 'none' },
    })
  } finally { restore() }

  const S = 2, pad = 40, head = 76, foot = 52
  const cw = shot.width / S, ch = shot.height / S
  const W = Math.max(760, Math.ceil(cw + pad * 2)), H = Math.ceil(head + 24 + ch + foot)
  const { c, ctx } = canvas(W, H, S)
  const muted = dark ? '#9aaba1' : BRAND.muted

  // page, then a light header strip so the wordmark reads in either theme
  ctx.fillStyle = dark ? '#050806' : '#f4f7f5'; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, head)
  ctx.fillStyle = BRAND.green; ctx.fillRect(0, 0, W, 6)
  drawWordmark(ctx, pad, 24, 32)
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'
  ctx.font = `500 14px ${BRAND.font}`; ctx.fillStyle = BRAND.muted
  const when = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })
  ctx.fillText(`${BRAND.site}  ·  ${when}`, W - pad, 41)

  // the capture, centred, on a soft shadow
  const x = Math.round((W - cw) / 2), y = head + 24
  ctx.save()
  ctx.shadowColor = dark ? 'rgba(0,0,0,0.55)' : 'rgba(15,31,23,0.10)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6
  ctx.fillStyle = bg; ctx.fillRect(x, y, cw, ch)
  ctx.restore()
  ctx.drawImage(shot, x, y, cw, ch)

  // footer
  ctx.font = `500 13px ${BRAND.font}`; ctx.fillStyle = muted
  ctx.textAlign = 'left'; ctx.fillText(source ? `Source: ${source}` : 'Polygon Intel', pad, H - foot / 2)
  ctx.textAlign = 'right'; ctx.fillText('Not investment advice', W - pad, H - foot / 2)
  return c
}
