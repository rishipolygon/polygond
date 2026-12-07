// Publishes due Instagram specs through the Instagram Graph API.
//
//   node scripts/ig/publish.mjs            publish everything due
//   node scripts/ig/publish.mjs --dry-run  show what would be published
//
// Needs (GitHub Actions secrets in CI, or .env.local locally):
//   IG_USER_ID       the Instagram professional account id
//   IG_ACCESS_TOKEN  a long-lived token with instagram_content_publish
//   IG_GRAPH_HOST    optional: graph.facebook.com (default, Facebook Login)
//                    or graph.instagram.com (Instagram Login)
//
// A spec is due when publish_at <= now and its id is not in social/published.json.
// Images must already be live at <site_url>/ig/<id>/NN.png (the site deploy hosts
// them); a spec whose images are not live yet is skipped and retried next run.
// Without a token the script runs as a dry run and exits cleanly.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const config = JSON.parse(readFileSync(join(root, 'autopilot', 'config.json'), 'utf8'))
const queueDir = join(root, 'social', 'queue')
const ledgerFile = join(root, 'social', 'published.json')

function loadEnvLocal() {
  const file = join(root, '.env.local')
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)\s*=\s*(.+)$/.exec(line.trim())
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
}
loadEnvLocal()

const { IG_USER_ID, IG_ACCESS_TOKEN } = process.env
const HOST = process.env.IG_GRAPH_HOST || 'graph.facebook.com'
const API = `https://${HOST}/v21.0`
const MAX_PER_RUN = 2
const dryRun = process.argv.includes('--dry-run') || !IG_USER_ID || !IG_ACCESS_TOKEN

if (config.paused) {
  console.log('autopilot is paused (autopilot/config.json), nothing published')
  process.exit(0)
}

function buildCaption(spec) {
  const lines = Array.isArray(spec.caption) ? spec.caption : [spec.caption]
  const parts = [lines.join('\n')]
  if (spec.note) parts.push(`Full note at ${config.site_url.replace(/^https?:\/\//, '')}`)
  if (spec.hashtags?.length) parts.push(spec.hashtags.join(' '))
  return parts.join('\n\n')
}

async function graph(path, params) {
  const body = new URLSearchParams({ ...params, access_token: IG_ACCESS_TOKEN })
  const res = await fetch(`${API}/${path}`, { method: 'POST', body })
  const json = await res.json()
  if (!res.ok || json.error) {
    // Keep Meta's code/subcode/trace id: "API access blocked" and token errors
    // share vague messages and are only told apart by these.
    const e = json.error || {}
    const ids = [`http ${res.status}`, e.type, e.code != null && `code ${e.code}`, e.error_subcode != null && `subcode ${e.error_subcode}`, e.fbtrace_id && `trace ${e.fbtrace_id}`].filter(Boolean)
    // Strip the numeric user id from the path so logs stay readable when it is masked.
    throw new Error(`${path.replace(/^\d+\//, '')}: ${e.message || 'request failed'} (${ids.join(', ')})`)
  }
  return json
}

async function waitReady(containerId) {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${API}/${containerId}?fields=status_code&access_token=${IG_ACCESS_TOKEN}`)
    const json = await res.json()
    if (json.status_code === 'FINISHED') return
    if (json.status_code === 'ERROR' || json.status_code === 'EXPIRED') throw new Error(`container ${containerId} ${json.status_code}`)
    await new Promise((r) => setTimeout(r, 4000))
  }
  throw new Error(`container ${containerId} not ready after 2 minutes`)
}

async function isLive(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' })
    return res.ok
  } catch {
    return false
  }
}

async function publish(spec, urls, caption) {
  let creationId
  if (urls.length === 1) {
    creationId = (await graph(`${IG_USER_ID}/media`, { image_url: urls[0], caption })).id
  } else {
    const children = []
    for (const image_url of urls) {
      const child = await graph(`${IG_USER_ID}/media`, { image_url, is_carousel_item: 'true' })
      await waitReady(child.id)
      children.push(child.id)
    }
    creationId = (await graph(`${IG_USER_ID}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption })).id
  }
  await waitReady(creationId)
  const { id } = await graph(`${IG_USER_ID}/media_publish`, { creation_id: creationId })
  return id
}

const ledger = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : []
const done = new Set(ledger.map((e) => e.id))
// Trend posts dated up to config.trend_approval_until wait for a person to approve
// them (npm run ig:approve -- <id>). Keyed on publish_at, so a held post stays held.
const lastGated = config.trend_approval_until || ''
const held = (s) => s.kind === 'trend' && !s.approved && s.publish_at.slice(0, 10) <= lastGated
const now = Date.now()
const due = readdirSync(queueDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(queueDir, f), 'utf8')))
  .filter((s) => !done.has(s.id) && Date.parse(s.publish_at) <= now)
  .filter((s) => {
    if (held(s)) console.log(`held for approval: ${s.id}`)
    return !held(s)
  })
  .sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at))
  .slice(0, MAX_PER_RUN)

if (!due.length) console.log('nothing due')
let changed = false
for (const spec of due) {
  const urls = spec.slides.map((_, i) => `${config.site_url}/ig/${spec.id}/${String(i + 1).padStart(2, '0')}.png`)
  const caption = buildCaption(spec)
  if (dryRun) {
    console.log(`[dry run] would publish ${spec.id} (${urls.length} image${urls.length > 1 ? 's' : ''})\n${caption}\n`)
    continue
  }
  const live = await Promise.all(urls.map(isLive))
  if (!live.every(Boolean)) {
    console.log(`skip ${spec.id}: images not live yet, will retry next run`)
    continue
  }
  try {
    const mediaId = await publish(spec, urls, caption)
    ledger.push({ id: spec.id, media_id: mediaId, published_at: new Date().toISOString(), slides: urls.length })
    changed = true
    console.log(`published ${spec.id} -> ${mediaId}`)
  } catch (err) {
    console.error(`failed ${spec.id}: ${err.message}`)
    process.exitCode = 1
  }
}
if (changed) writeFileSync(ledgerFile, JSON.stringify(ledger, null, 2) + '\n')
