// Links between the three parts of the site: the Desk (explainers), Polygon Intel (live data) and
// research notes. No React here.
//
// An explainer names the Intel view that shows its subject live with `intel:` in its front matter:
//   cme, cme:forward, cme:settle    the CMA view and its tabs
//   overview:spreads, overview:curve  a card on the overview
//   markets:<series id>             one series in Markets, e.g. markets:crack_321f
//   pipelines, pipelines:<pipeline id>   the pipeline map, optionally with one line picked
//   balances, macro, odds, technicals
import { explainers, industryOf } from './learn.js'
import { posts } from './posts.js'
import { pillarOf } from './energy.js'

const VIEW_LABEL = { overview: 'Overview', markets: 'Markets', technicals: 'Technicals', cme: 'CMA', pipelines: 'Fundamentals', balances: 'Fundamentals', macro: 'Macro', odds: 'Odds' }
// names for the Markets series explainers point at (the terminal's own list is in intel/Terminal.jsx)
const SERIES_LABEL = { wti_f1: 'WTI crude', wcs: 'WCS Hardisty', wcs_wti: 'WCS–WTI', hh_ab: 'Henry Hub–Alberta gas', ttf_hh: 'TTF–Henry Hub', crack_321f: '3-2-1 crack', brent_wti_f: 'Brent–WTI' }
const SUB_LABEL = { 'cme:forward': 'forward months and strips', 'cme:settle': 'daily settlements', 'cme:month': 'this month', 'overview:spreads': 'live spreads', 'overview:curve': 'forward curves' }

export function parseIntel(t) {
  if (!t) return null
  const [v, sub] = t.split(':')
  return VIEW_LABEL[v] ? { v, sub: sub || null } : null
}

// URL inside the terminal
export function intelHref(t) {
  const x = parseIntel(t)
  if (!x) return '/intel'
  if (x.v === 'markets' && x.sub) return `/intel?v=markets&s=${encodeURIComponent(x.sub)}`
  if (x.v === 'cme' && x.sub) return `/intel?v=cme&tab=${x.sub}`
  if (x.v === 'overview' && x.sub) return `/intel?v=overview#${x.sub}`
  if (x.v === 'pipelines' && x.sub) return `/intel?v=pipelines&pl=${encodeURIComponent(x.sub)}`
  return `/intel?v=${x.v}`
}
export function intelLabel(t, seriesName) {
  const x = parseIntel(t)
  if (!x) return 'Polygon Intel'
  return `${VIEW_LABEL[x.v]}${x.sub ? `, ${seriesName || SERIES_LABEL[x.sub] || SUB_LABEL[`${x.v}:${x.sub}`] || x.sub}` : ''}`
}

// —— Intel → Desk ——
// Which explainers go with a view, a CMA tab, a series or a spread.
const bySlug = (s) => explainers.find((e) => e.slug === s)
const SPREAD_DESK = [
  [/^brent_wti/, 'brent-wti-spread'],
  [/^(crack_321|rb_crack|ho_crack|ho_rb)/, 'crack-spreads'],
  [/^ttf_/, 'transatlantic-gas-spread'],
  [/^(wti|brent|ng)_(m1m|zz|hj|vf)/, 'calendar-spreads-and-strips'],
  [/^(wcs_wti|hh_ab)$/, 'western-canada-egress'],
]
export function deskForSpread(id) {
  const hit = SPREAD_DESK.find(([re]) => re.test(id))
  return hit ? bySlug(hit[1]) : null
}
export function deskFor({ view, tab, series } = {}) {
  const out = []
  const add = (e) => { if (e && !out.includes(e)) out.push(e) }
  for (const e of explainers) {
    const x = parseIntel(e.intel)
    if (!x || x.v !== view) continue
    if (view === 'markets' && series && x.sub === series) add(e)
    if (view === 'cme' && (x.sub === tab || (!x.sub && tab === 'month'))) add(e)
  }
  if (view === 'markets' && series) add(deskForSpread(series))
  for (const e of explainers) {
    const x = parseIntel(e.intel)
    if (x && x.v === view && !(view === 'markets' && x.sub)) add(e)
  }
  return out
}

// —— Desk ↔ research ——
const STOP = new Set('the a an and or of to in on for with how what why is are it its by at from as be this that their your vs into out up off one two'.split(' '))
const words = (s) => (s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w))
const overlap = (a, bset) => a.reduce((n, w) => n + (bset.has(w) ? 1 : 0), 0)

// Research notes for an explainer: the ones it names first, then notes in its pillar that share the most words
export function researchFor(e, n = 3) {
  const pillar = industryOf(e.industry)?.pillar
  const named = e.research.map((s) => posts.find((p) => p.slug === s)).filter(Boolean)
  const key = new Set(words(`${e.title} ${e.summary}`))
  const scored = posts.filter((p) => !named.includes(p) && pillarOf(p) === pillar)
    .map((p, i) => ({ p, i, s: overlap(words(`${p.title} ${p.summary} ${p.tags?.join(' ')}`), key) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
  return [...named, ...scored.map((x) => x.p)].slice(0, n)
}

// Explainers for a research note: those that name it, then those whose subject the note's text covers most
const IND_OF_PILLAR = { 'oil-gas': 'oil-gas', power: 'power', 'ai-infra': 'ai', capital: 'finance' }
export function deskForPost(post, n = 3) {
  const named = explainers.filter((e) => e.research.includes(post.slug))
  const body = new Set(words(`${post.title} ${post.summary} ${post.body}`))
  const home = IND_OF_PILLAR[pillarOf(post)]
  const scored = explainers.filter((e) => !named.includes(e))
    .map((e) => { const k = words(e.title); return { e, s: k.length ? overlap(k, body) / k.length + (e.industry === home ? 0.25 : 0) : 0 } })
    .filter((x) => x.s >= 0.75)
    .sort((a, b) => b.s - a.s)
  return [...named, ...scored.map((x) => x.e)].slice(0, n)
}
