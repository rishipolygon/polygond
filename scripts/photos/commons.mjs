// Wikimedia Commons client for the photo pipeline. Keyless, rate-limit aware.
// Only openly licensed files are accepted (public domain, CC0, CC BY, CC BY-SA).

import { spawnSync } from 'node:child_process'

// Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 (Node >= 22.21).
// In proxied environments, re-run ourselves once with it set.
if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ['--no-warnings', ...process.argv.slice(1)], {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  })
  process.exit(r.status ?? 1)
}

const API = 'https://commons.wikimedia.org/w/api.php'
const UA = 'PolygonDigitalPhotoPipeline/1.0 (editorial photo lookup; https://polygond.com)'
const OK_LICENSE = /^(public domain|pd|cc0|cc[ -]by(?:[ -]sa)?[ -]\d|cc[ -]by(?:[ -]sa)?$)/i

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// fetch with polite backoff on 429/5xx (the shared egress IP is often throttled)
export async function politeFetch(url, tries = 8) {
  for (let i = 0; i < tries; i++) {
    await sleep(Number(process.env.PHOTO_PACE_MS) || 1200) // stay under per-client rate limits (raise PHOTO_PACE_MS on shared IPs)
    let res
    try {
      res = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(45000) })
    } catch (e) {
      process.stderr.write(`  network error (${e.name}), retrying\n`)
      await sleep(5000 * (i + 1))
      continue
    }
    if (res.ok) return res
    if (res.status === 429 || res.status >= 500) {
      const wait = Math.max(Number(res.headers.get('retry-after')) || 0, 5 * (i + 1)) * 1000
      process.stderr.write(`  ${res.status}, retrying in ${Math.round(wait / 1000)}s\n`)
      await sleep(wait)
      continue
    }
    throw new Error(`${res.status} ${url}`)
  }
  throw new Error(`gave up after ${tries} tries: ${url}`)
}

const strip = (html = '') => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim()

function shape(page, width) {
  const i = page.imageinfo?.[0]
  if (!i) return null
  const m = i.extmetadata || {}
  const license = strip(m.LicenseShortName?.value)
  return {
    title: page.title,
    width: i.width,
    height: i.height,
    mime: i.mime,
    thumb: i.thumburl,
    page: i.descriptionurl,
    license,
    licenseOk: OK_LICENSE.test(license),
    author: strip(m.Artist?.value) || 'Unknown',
    description: strip(m.ImageDescription?.value).slice(0, 160),
    requested: width,
  }
}

export async function search(query, { limit = 12, width = 1600 } = {}) {
  const q = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6',
    gsrsearch: `${query} filetype:bitmap`, gsrlimit: String(limit),
    prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: String(width),
  })
  const data = await (await politeFetch(`${API}?${q}`)).json()
  return Object.values(data.query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .map((p) => shape(p, width))
    .filter((p) => p && /jpeg|png/.test(p.mime))
}

export async function info(title, width = 1600) {
  const q = new URLSearchParams({
    action: 'query', format: 'json', titles: title,
    prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: String(width),
  })
  const data = await (await politeFetch(`${API}?${q}`)).json()
  const page = Object.values(data.query?.pages || {})[0]
  return page ? shape(page, width) : null
}

// One API request for many files (Commons allows up to 50 titles per query).
export async function infoMany(titles, width = 1600) {
  const out = {}
  for (let i = 0; i < titles.length; i += 50) {
    const q = new URLSearchParams({
      action: 'query', format: 'json', titles: titles.slice(i, i + 50).join('|'),
      prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: String(width),
    })
    const data = await (await politeFetch(`${API}?${q}`)).json()
    // map requested titles through Commons' normalisation (underscores, case)
    const norm = Object.fromEntries((data.query?.normalized || []).map((n) => [n.to, n.from]))
    for (const page of Object.values(data.query?.pages || {})) {
      const shaped = shape(page, width)
      if (shaped) out[norm[page.title] || page.title] = shaped
    }
  }
  return out
}

export async function download(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await politeFetch(url)
      return Buffer.from(await res.arrayBuffer())
    } catch (e) {
      if (i === tries - 1) throw e
      process.stderr.write(`  body read failed (${e.name}), retrying\n`)
    }
  }
}
