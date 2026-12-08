// Pull the photo each post declares in its front matter.
//
//   photo: File:Some_name.jpg        (a Wikimedia Commons file title)
//   photo_focus: 50% 35%             (optional crop focus, CSS object-position)
//   photo_alt: A gas turbine hall    (optional alt text)
//
// Writes public/photos/<slug>.jpg (~1600-1920w, hero + share cards), <slug>-sm.jpg (~800-960w;
// Commons snaps thumbnails to standard widths),
// thumbnails) and records credit + licence in src/lib/photos.json, which the site
// and the share-card builders read. Run: npm run photos. Files are committed.
// Re-running skips posts already fetched; pass --force to refetch.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { infoMany, download } from './commons.mjs'

// Make the ~960px thumbnail locally when Python + Pillow are available, so each
// photo costs one download; otherwise fetch Commons' own 960px rendition.
function resizeLocally(src, dest, width) {
  const py = `from PIL import Image\nim=Image.open(${JSON.stringify(src)}).convert('RGB')\nh=round(im.height*${width}/im.width)\nim.resize((${width},h),Image.LANCZOS).save(${JSON.stringify(dest)},quality=82,optimize=True,progressive=True)`
  const r = spawnSync('python3', ['-c', py], { stdio: 'ignore' })
  return r.status === 0
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const postsDir = join(root, 'src/posts')
const outDir = join(root, 'public/photos')
const manifestPath = join(root, 'src/lib/photos.json')
const force = process.argv.includes('--force')

const fm = (text) => {
  const meta = {}
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (m) for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["'](.*)["']$/, '$1')
  }
  return meta
}

mkdirSync(outDir, { recursive: true })
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
let failed = 0

const wanted = []
for (const f of readdirSync(postsDir).filter((f) => f.endsWith('.md')).sort()) {
  const slug = f.replace(/\.md$/, '')
  const meta = fm(readFileSync(join(postsDir, f), 'utf8'))
  if (!meta.photo) continue
  const have = manifest[slug]?.source === meta.photo && existsSync(join(outDir, `${slug}.jpg`))
  if (have && !force) { console.log('have ', slug); continue }
  wanted.push({ slug, meta })
}

const infos = wanted.length ? await infoMany(wanted.map((w) => w.meta.photo), 1600) : {}

for (const { slug, meta } of wanted) {
  try {
    const big = infos[meta.photo] || infos[meta.photo.replace(/_/g, ' ')]
    if (!big) throw new Error(`not found on Commons: ${meta.photo}`)
    if (!big.licenseOk) throw new Error(`licence not accepted (${big.license}): ${meta.photo}`)
    if (big.width < 1200) throw new Error(`too small (${big.width}px wide): ${meta.photo}`)
    const bigPath = join(outDir, `${slug}.jpg`)
    const smPath = join(outDir, `${slug}-sm.jpg`)
    writeFileSync(bigPath, await download(big.thumb))
    if (!resizeLocally(bigPath, smPath, 960)) {
      writeFileSync(smPath, await download(big.thumb.replace(/\/\d+px-/, '/960px-')))
    }
    manifest[slug] = {
      source: meta.photo,
      page: big.page,
      author: big.author,
      license: big.license,
      alt: meta.photo_alt || big.description || '',
      focus: meta.photo_focus || '50% 50%',
      ratio: +(big.width / big.height).toFixed(3),
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n') // save as we go
    console.log('fetched', slug, '←', big.title, `(${big.license})`)
  } catch (e) {
    failed++
    console.error('FAIL ', slug, e.message)
  }
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
process.exit(failed ? 1 : 0)
