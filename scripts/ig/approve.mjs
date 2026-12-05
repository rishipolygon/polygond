// Marks a queued trend post as approved by a person. Commit and push afterwards.
//   npm run ig:approve -- 2026-12-07-some-slug
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, basename } from 'node:path'

const id = basename(process.argv[2] || '', '.json')
if (!id) throw new Error('usage: npm run ig:approve -- <post id>')
const file = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'social', 'queue', `${id}.json`)
const spec = JSON.parse(readFileSync(file, 'utf8'))
spec.approved = true
writeFileSync(file, JSON.stringify(spec, null, 2) + '\n')
console.log(`approved ${id}`)
