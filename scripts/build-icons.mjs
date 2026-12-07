// Favicons and the Apple touch icon: the Ridge mark in paper on a dark
// rounded tile. Run with `npm run icons` after changing src/lib/mark.js.
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { markSvg } from '../src/lib/mark.js'

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const INK = '#0B0C0E'
const PAPER = '#F5F4F1'

// size: output px; fill: how much of the tile the mark spans; radius: corner share
const ICONS = [
  { file: 'favicon-16.png', size: 16, fill: 0.86, radius: 0.22 },
  { file: 'favicon-32.png', size: 32, fill: 0.78, radius: 0.22 },
  { file: 'app-icon-180.png', size: 180, fill: 0.6, radius: 0.22 },
]

for (const { file, size, fill, radius } of ICONS) {
  const s = size * fill
  const o = (size - s) / 2
  const k = s / 100
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<rect width="${size}" height="${size}" rx="${size * radius}" fill="${INK}"/>
${markSvg(PAPER, (x, y) => [o + x * k, o + y * k])}
</svg>`
  writeFileSync(join(pub, file), new Resvg(svg).render().asPng())
  console.log('wrote public/' + file)
}
