// Favicons, app icons and the logo search engines show: the Ridge mark in
// Polygon green on a dark rounded tile. Run with `npm run icons` after
// changing src/lib/mark.js.
//
// Google shows a site's favicon next to its results. It needs an icon that is
// a multiple of 48 px (48, 96, 192 ...), so the 48/96/192/512 sizes and
// favicon.ico matter. logo-512.png is the Organization logo in the JSON-LD.
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { markSvg } from '../src/lib/mark.js'

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const INK = '#0B0C0E'
const GREEN = '#22C55E'

function tile(size, fill, radius) {
  const s = size * fill, o = (size - s) / 2, k = s / 100
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<defs><radialGradient id="g" cx="70%" cy="20%" r="90%"><stop offset="0" stop-color="#16271c"/><stop offset="1" stop-color="${INK}"/></radialGradient></defs>
<rect width="${size}" height="${size}" rx="${size * radius}" fill="url(#g)"/>
${markSvg(GREEN, (x, y) => [o + x * k, o + y * k])}
</svg>`
}

// size: output px; fill: how much of the tile the mark spans; radius: corner share
const ICONS = [
  { file: 'favicon-16.png', size: 16, fill: 0.86, radius: 0.22 },
  { file: 'favicon-32.png', size: 32, fill: 0.78, radius: 0.22 },
  { file: 'favicon-48.png', size: 48, fill: 0.74, radius: 0.22 },
  { file: 'favicon-96.png', size: 96, fill: 0.7, radius: 0.22 },
  { file: 'app-icon-180.png', size: 180, fill: 0.6, radius: 0.22 },
  { file: 'icon-192.png', size: 192, fill: 0.6, radius: 0.22 },
  { file: 'icon-512.png', size: 512, fill: 0.6, radius: 0.22 },
  // Square, full-bleed for Android "maskable" icons and the search logo.
  { file: 'icon-maskable-512.png', size: 512, fill: 0.5, radius: 0 },
  { file: 'logo-512.png', size: 512, fill: 0.66, radius: 0.22 },
]

const png = {}
for (const { file, size, fill, radius } of ICONS) {
  png[file] = new Resvg(tile(size, fill, radius)).render().asPng()
  writeFileSync(join(pub, file), png[file])
  console.log('wrote public/' + file)
}

// SVG favicon for modern browsers (crisp at any size).
writeFileSync(join(pub, 'favicon.svg'), tile(100, 0.78, 0.22))
console.log('wrote public/favicon.svg')

// favicon.ico with 16, 32 and 48 px PNG images inside (browsers and crawlers
// that ask for /favicon.ico directly).
const parts = ['favicon-16.png', 'favicon-32.png', 'favicon-48.png'].map((f) => png[f])
const sizes = [16, 32, 48]
const head = Buffer.alloc(6 + 16 * parts.length)
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(parts.length, 4)
let off = head.length
parts.forEach((p, i) => {
  const e = 6 + i * 16
  head.writeUInt8(sizes[i] % 256, e); head.writeUInt8(sizes[i] % 256, e + 1)
  head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3)
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6)
  head.writeUInt32LE(p.length, e + 8); head.writeUInt32LE(off, e + 12)
  off += p.length
})
writeFileSync(join(pub, 'favicon.ico'), Buffer.concat([head, ...parts]))
console.log('wrote public/favicon.ico')
