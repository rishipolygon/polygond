// Find candidate photos. Usage: npm run photo:search -- "natural gas turbine power plant"
// Prints Commons file titles you can paste into a post's `photo:` front matter.
import { search } from './commons.mjs'

const query = process.argv.slice(2).join(' ')
if (!query) { console.error('usage: npm run photo:search -- "<query>"'); process.exit(1) }
const rows = await search(query)
for (const r of rows) {
  const tag = r.licenseOk ? 'ok ' : 'NO '
  const ar = (r.width / r.height).toFixed(2)
  console.log(`${tag} ${r.title}  ${r.width}x${r.height} (${ar})  ${r.license}  by ${r.author.slice(0, 40)}`)
}
