// Renders Instagram specs to PNG.
//   node scripts/ig/render.mjs                 every spec in social/queue not yet rendered
//   node scripts/ig/render.mjs path/to/spec.json [--force]
// Output: public/ig/<id>/01.png, 02.png, ... (1080 x 1350). The site deploy hosts
// them at https://polygond.com/ig/<id>/NN.png, which is where Instagram fetches them.

import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { renderSlide, W } from './templates.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..', '..')
const fontDir = join(root, 'scripts', 'og-assets', 'fonts')
const queueDir = join(root, 'social', 'queue')
const outRoot = join(root, 'public', 'ig')
const config = JSON.parse(readFileSync(join(root, 'autopilot', 'config.json'), 'utf8'))

const args = process.argv.slice(2)
const force = args.includes('--force')
const files = args.filter((a) => !a.startsWith('--')).map((a) => resolve(a))
const specs = (files.length ? files : readdirSync(queueDir).filter((f) => f.endsWith('.json')).map((f) => join(queueDir, f)))

const fontFiles = readdirSync(fontDir).filter((f) => /\.(ttf|otf)$/.test(f)).map((f) => join(fontDir, f))

let rendered = 0
for (const file of specs) {
  const spec = JSON.parse(readFileSync(file, 'utf8'))
  spec.handle ??= config.instagram_handle
  const outDir = join(outRoot, spec.id)
  if (!force && existsSync(join(outDir, '01.png'))) continue
  mkdirSync(outDir, { recursive: true })
  spec.slides.forEach((_, i) => {
    const svg = renderSlide(spec, i)
    const png = new Resvg(svg, {
      fitTo: { mode: 'width', value: W },
      font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Plus Jakarta Sans' },
    }).render().asPng()
    writeFileSync(join(outDir, `${String(i + 1).padStart(2, '0')}.png`), png)
    if (args.includes('--svg')) writeFileSync(join(outDir, `${String(i + 1).padStart(2, '0')}.svg`), svg)
  })
  rendered++
  console.log(`rendered ${spec.id} (${spec.slides.length} slide${spec.slides.length > 1 ? 's' : ''})`)
}
console.log(rendered ? `done: ${rendered} spec(s)` : 'nothing to render')
