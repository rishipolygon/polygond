import { Cpu, Zap, Flame, Landmark } from 'lucide-react'

// Loads every .md file in src/learn at build time: the Desk explainers.
// An explainer looks like:
//
// ---
// title: Energy vs capacity
// industry: power            (ai | power | oil-gas | finance)
// order: 1                   (position within its industry)
// track: start              (start = basics, core = how it works, deeper = go deeper)
// summary: One sentence for the card and the share preview.
// resources: pjm-rpm, aeso   (ids from lib/resources.js)
// intel: cme:forward          (optional: the Polygon Intel view that shows it live; see lib/links.js)
// research: the-storage-hole (optional: research notes to show first under it)
// ---
//
// The filename becomes the URL slug: energy-vs-capacity.md -> /desk/energy-vs-capacity
// scripts/build-og-pages.mjs reads the same folder to write the share pages.

const files = import.meta.glob('../learn/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// The four Desk industries. `pillar` is the matching research pillar
// (lib/energy.js), used to show related notes under each explainer.
export const INDUSTRIES = [
  { key: 'ai', label: 'AI', pillar: 'ai-infra', icon: Cpu, text: 'Data centers, chips and the power behind them.' },
  { key: 'power', label: 'Power', pillar: 'power', icon: Zap, text: 'How grids, power plants and electricity markets work.' },
  { key: 'oil-gas', label: 'Oil & Gas', pillar: 'oil-gas', icon: Flame, text: 'From the wellhead to the export terminal.' },
  { key: 'finance', label: 'Finance', pillar: 'capital', icon: Landmark, text: 'How energy projects are paid for and priced.' },
]

export const TRACKS = [
  { key: 'start', label: 'Start here', text: 'The basics, from the ground up.' },
  { key: 'core', label: 'How it works', text: 'The machinery behind the headlines.' },
  { key: 'deeper', label: 'Go deeper', text: 'The issues shaping the industry now.' },
]

const trackRank = (t) => TRACKS.findIndex((x) => x.key === t)

export const industryOf = (key) => INDUSTRIES.find((i) => i.key === key)

function parseFrontmatter(text) {
  const meta = {}
  let body = text
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (match) {
    body = text.slice(match[0].length)
    for (const line of match[1].split(/\r?\n/)) {
      const idx = line.indexOf(':')
      if (idx === -1) continue
      meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim().replace(/^["'](.*)["']$/, '$1')
    }
  }
  return { meta, body }
}

const WORDS_PER_MINUTE = 220

export const explainers = Object.entries(files)
  .map(([path, raw]) => {
    const slug = path.split('/').pop().replace(/\.md$/, '')
    const { meta, body } = parseFrontmatter(raw)
    return {
      slug,
      title: meta.title || slug,
      industry: meta.industry || '',
      order: Number(meta.order) || 99,
      track: ['start', 'core', 'deeper'].includes(meta.track) ? meta.track : 'start',
      summary: meta.summary || '',
      resources: meta.resources ? meta.resources.split(',').map((r) => r.trim()).filter(Boolean) : [],
      intel: meta.intel || null,
      research: meta.research ? meta.research.split(',').map((r) => r.trim()).filter(Boolean) : [],
      minutes: Math.max(1, Math.round(body.split(/\s+/).length / WORDS_PER_MINUTE)),
      body,
    }
  })
  .sort(
    (a, b) =>
      INDUSTRIES.findIndex((i) => i.key === a.industry) - INDUSTRIES.findIndex((i) => i.key === b.industry) ||
      trackRank(a.track) - trackRank(b.track) ||
      a.order - b.order
  )
