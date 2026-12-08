// Helpers for baking a post's photo into the share cards (OG + story).
// resvg cannot fetch, so the JPEG is inlined as a data URI and positioned by hand
// to "cover" a box while honouring the post's photo_focus.

import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const manifestPath = join(root, 'src/lib/photos.json')
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}

export function cardPhoto(slug) {
  const meta = manifest[slug]
  const file = join(root, 'public/photos', `${slug}.jpg`)
  if (!meta || !existsSync(file)) return null
  const [fx, fy] = (meta.focus || '50% 50%').split(/\s+/).map((v) => parseFloat(v) / 100)
  return {
    href: `data:image/jpeg;base64,${readFileSync(file).toString('base64')}`,
    ratio: meta.ratio,
    fx: Number.isFinite(fx) ? fx : 0.5,
    fy: Number.isFinite(fy) ? fy : 0.5,
    credit: `Photo: ${meta.author.length > 34 ? meta.author.slice(0, 33) + '…' : meta.author} · ${meta.license}`,
  }
}

// <image> that covers (x, y, w, h), cropped around the focus point
export function coverImage(p, x, y, w, h) {
  let iw = w, ih = w / p.ratio
  if (ih < h) { ih = h; iw = h * p.ratio }
  const ix = x - (iw - w) * p.fx
  const iy = y - (ih - h) * p.fy
  const id = `clip${Math.round(x)}${Math.round(y)}`
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
  <image href="${p.href}" x="${ix.toFixed(1)}" y="${iy.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" preserveAspectRatio="none" clip-path="url(#${id})"/>`
}
