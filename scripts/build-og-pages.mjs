// Post-build step: emit a static HTML shell for every real route in the app.
//
// The site is a client-side SPA, but social crawlers (LinkedIn, X, Slack, iMessage)
// do NOT run JavaScript, they read Open Graph tags from the raw HTML at the URL.
// So we clone the built index.html (which already carries the correct hashed asset
// tags, so the React app still boots for humans) and swap the <title>, description
// and <!-- og:start -->...<!-- og:end --> block for per-page values.
//
// Two things depend on these files existing:
//
//   1. Crawlers get real per-page metadata instead of the generic site card.
//   2. GitHub Pages returns 200 instead of falling through to 404.html. Only genuinely
//      unknown URLs should 404. A 404 status on /blog or /about keeps the page out
//      of the back/forward cache, tells crawlers the page does not exist, and makes
//      browsers apply heuristic caching to the document.
//
// Each page is written twice, as <route>.html and <route>/index.html, because those
// resolve differently on static hosts. Emitting both means /about, /about/ and
// /blog/<slug> all answer 200 directly, with no redirect hop to a trailing slash.
//
// Runs as part of `npm run build`, after `vite build`.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const distDir = join(root, 'dist')
const postsDir = join(root, 'src', 'posts')
const SITE = 'https://polygond.com'

const indexPath = join(distDir, 'index.html')
if (!existsSync(indexPath)) {
  console.error('build-og-pages: dist/index.html not found — run vite build first')
  process.exit(1)
}
const template = readFileSync(indexPath, 'utf8')

function parseFrontmatter(text) {
  const meta = {}
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const idx = line.indexOf(':')
      if (idx === -1) continue
      let value = line.slice(idx + 1).trim().replace(/^["'](.*)["']$/, '$1')
      meta[line.slice(0, idx).trim()] = value
    }
  }
  return meta
}

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function ogBlock({ title, description, url, image, type }) {
  return `<!-- og:start -->
    <meta property="og:type" content="${esc(type)}" />
    <meta property="og:site_name" content="Polygon Digital" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${esc(image)}" />
    <!-- og:end -->`
}

const posts = readdirSync(postsDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ slug: f.replace(/\.md$/, ''), meta: parseFrontmatter(readFileSync(join(postsDir, f), 'utf8')) }))

// Builds one page from the index.html shell.
// Search: each page names its own canonical URL, can opt out of the index, and
// can add JSON-LD (Article, SoftwareApplication ...) after the site-wide graph.
function render({ title, description, url, image, type, noindex = false, ld = null }) {
  let html = template
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${esc(url)}" />`)
  if (noindex) html = html.replace(/<meta name="robots" content="[^"]*" \/>/, '<meta name="robots" content="noindex, follow" />')
  if (ld) html = html.replace('<!-- ld:end -->', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n    <!-- ld:end -->`)
  return html
    .replace(/<!-- og:start -->[\s\S]*?<!-- og:end -->/, ogBlock({ title, description, url, image, type }))
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(
      /<meta name="description" content="[\s\S]*?" \/>/,
      `<meta name="description" content="${esc(description)}" />`
    )
}

// Writes the page at both <route>.html and <route>/index.html so the URL resolves
// without a redirect whichever form the host prefers. `route` has no leading slash.
function writeRoute(route, html) {
  mkdirSync(dirname(join(distDir, `${route}.html`)), { recursive: true })
  writeFileSync(join(distDir, `${route}.html`), html)
  const dir = join(distDir, route)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
}

let count = 0

// —— the static routes ——
const ROUTES = [
  {
    route: 'blog',
    title: 'Research notes · Polygon Digital',
    description:
      'Every Polygon Digital research note, on oil and gas, power markets and the infrastructure behind AI.',
  },
  // The /brief archive is switched off for now (src/lib/briefs.js, BRIEFS_PAGE_ENABLED).
  // Put this entry back when it is switched on.
  /* {
    route: 'brief',
    title: 'The weekly brief · Polygon Digital',
    description:
      'One page a week: the three changes in energy and AI power that mattered, why each one matters, and the dates to watch.',
  }, */
  {
    route: 'intel',
    title: 'Polygon Intel · Market intelligence on one screen',
    description:
      'Polygon Intel: prices, rates, FX, balances and prediction-market odds in one live terminal.',
  },
  {
    route: 'polygon-intel',
    title: 'Polygon Intel · Market intelligence on one screen',
    description:
      'Prices, rates, FX, balances and prediction-market odds in one live terminal, for analysts, trade teams and executives. Free during early access.',
  },
  {
    route: 'intel/login',
    title: 'Sign in · Polygon Intel',
    description: 'Sign in to Polygon Intel, market intelligence on one screen.',
  },
  { route: 'terms', title: 'Terms of Service · Polygon Digital', description: 'The terms for using polygond.com and Polygon Intel.' },
  { route: 'privacy', title: 'Privacy Policy · Polygon Digital', description: 'What personal information Polygon Digital collects, why, and how it is protected.' },
  { route: 'disclaimer', title: 'Investment Disclaimer · Polygon Digital', description: 'Polygon Digital and Polygon Intel give general market information, not investment advice.' },
  {
    route: 'about',
    title: 'About · Polygon Digital',
    description:
      'Polygon Digital is an independent research platform covering oil and gas, power markets and the infrastructure behind AI, and the maker of Polygon Intel, a live market terminal.',
  },
  {
    route: 'desk',
    title: 'The Desk · Polygon Digital',
    description:
      'Explainers on AI, power, oil and gas and energy finance, from the basics to the issues shaping each industry now.',
  },
]

const ORG = { '@id': `${SITE}/#org` }
const INTEL_APP = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Polygon Intel',
  url: `${SITE}/polygon-intel`,
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Web browser',
  description: 'A live market terminal for energy and macro: crude, heavy oil, refining spreads, natural gas, FX, rates, EIA balances and Kalshi and Polymarket odds on one screen, with three insights on every series and a dashboard built from your topics.',
  image: `${SITE}/og/intel.png`,
  screenshot: `${SITE}/intel/terminal-v3-dark.jpg`,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'CAD', description: 'Free during early access' },
  publisher: ORG,
}
const NOINDEX = new Set(['intel', 'intel/login'])
const sitemap = [{ loc: `${SITE}/`, priority: '1.0' }]

for (const { route, title, description } of ROUTES) {
  const isIntel = route === 'polygon-intel' || route.startsWith('intel')
  writeRoute(
    route,
    render({
      title,
      description,
      url: `${SITE}/${route}`,
      image: `${SITE}/og/${isIntel ? 'intel' : 'site'}.png`,
      type: 'website',
      noindex: NOINDEX.has(route),
      ld: route === 'polygon-intel' ? INTEL_APP : null,
    })
  )
  if (!NOINDEX.has(route)) sitemap.push({ loc: `${SITE}/${route}`, priority: route === 'polygon-intel' ? '0.9' : ['terms', 'privacy', 'disclaimer'].includes(route) ? '0.3' : '0.8' })
  count++
  console.log('wrote', `dist/${route}.html + dist/${route}/index.html`)
}

// —— one page per post ——
for (const { slug, meta } of posts) {
  const title = meta.title || slug
  const description = meta.summary || ''
  const image = `${SITE}/og/${slug}.png`

  const html = render({
    title: `${title} · Polygon Digital`,
    description,
    url: `${SITE}/blog/${slug}`,
    image,
    type: 'article',
    ld: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: title,
      description,
      image: [image],
      datePublished: meta.date || undefined,
      dateModified: meta.updated || meta.date || undefined,
      author: { '@type': 'Person', name: 'Rishi B.', url: `${SITE}/about` },
      publisher: ORG,
      mainEntityOfPage: `${SITE}/blog/${slug}`,
    },
  })
  sitemap.push({ loc: `${SITE}/blog/${slug}`, lastmod: meta.updated || meta.date, priority: '0.8' })

  if (!html.includes(image)) {
    console.warn(`build-og-pages: WARNING og block not injected for ${slug}`)
  }

  writeRoute(join('blog', slug), html)
  count++
  console.log('wrote', `dist/blog/${slug}.html + dist/blog/${slug}/index.html`)
}

// —— one page per Desk explainer ——
const learnDir = join(root, 'src', 'learn')
for (const f of readdirSync(learnDir).filter((f) => f.endsWith('.md'))) {
  const slug = f.replace(/\.md$/, '')
  const meta = parseFrontmatter(readFileSync(join(learnDir, f), 'utf8'))
  writeRoute(
    join('desk', slug),
    render({
      title: `${meta.title || slug} · The Desk · Polygon Digital`,
      description: meta.summary || '',
      url: `${SITE}/desk/${slug}`,
      image: existsSync(join(root, 'public', 'og', 'desk', `${slug}.png`)) ? `${SITE}/og/desk/${slug}.png` : `${SITE}/og/site.png`,
      type: 'article',
      ld: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: meta.title || slug,
        description: meta.summary || '',
        author: { '@type': 'Organization', name: 'Polygon Digital', url: SITE },
        publisher: ORG,
        isPartOf: { '@type': 'CreativeWorkSeries', name: 'The Desk', url: `${SITE}/desk` },
        mainEntityOfPage: `${SITE}/desk/${slug}`,
      },
    })
  )
  sitemap.push({ loc: `${SITE}/desk/${slug}`, priority: '0.6' })
  count++
  console.log('wrote', `dist/desk/${slug}.html + dist/desk/${slug}/index.html`)
}

// —— one page per weekly brief ——
const briefDir = join(root, 'src', 'briefs')
if (existsSync(briefDir)) {
  for (const f of readdirSync(briefDir).filter((f) => f.endsWith('.md'))) {
    const slug = f.replace(/\.md$/, '')
    const meta = parseFrontmatter(readFileSync(join(briefDir, f), 'utf8'))
    writeRoute(
      join('brief', slug),
      render({
        title: `${meta.title || slug} · Polygon Digital`,
        description: meta.summary || '',
        url: `${SITE}/brief/${slug}`,
        image: existsSync(join(root, 'public', 'og', 'brief', `${slug}.png`)) ? `${SITE}/og/brief/${slug}.png` : `${SITE}/og/site.png`,
        type: 'article',
      })
    )
    count++
  }
}

// —— search engines and AI crawlers ——
// sitemap.xml: every page we want found. robots.txt: allow search and AI
// crawlers, keep the signed-in terminal out. llms.txt: a plain map of the site
// for AI assistants (https://llmstxt.org).
const xmlEsc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
writeFileSync(
  join(distDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${xmlEsc(u.loc)}</loc>${u.lastmod ? `<lastmod>${xmlEsc(u.lastmod)}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`
)
writeFileSync(
  join(distDir, 'robots.txt'),
  `# polygond.com
User-agent: *
Allow: /
Disallow: /intel
Allow: /intel/login

# AI assistants and search: welcome to read the public research.
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: Claude-User
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE}/sitemap.xml
`
)
const postLines = posts
  .slice()
  .sort((a, b) => String(b.meta.date || '').localeCompare(String(a.meta.date || '')))
  .map(({ slug, meta }) => `- [${meta.title || slug}](${SITE}/blog/${slug})${meta.summary ? `: ${meta.summary}` : ''}`)
const deskLines = readdirSync(learnDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ slug: f.replace(/\.md$/, ''), meta: parseFrontmatter(readFileSync(join(learnDir, f), 'utf8')) }))
  .map(({ slug, meta }) => `- [${meta.title || slug}](${SITE}/desk/${slug})`)
writeFileSync(
  join(distDir, 'llms.txt'),
  `# Polygon Digital

> Independent research on energy, power markets and the infrastructure behind AI, based in Calgary, Canada. Polygon Digital publishes research notes, The Desk explainers, and Polygon Intel, a live market terminal for energy and macro data.

Contact: rishabh.yyc@gmail.com. Nothing on this site is investment advice (${SITE}/disclaimer).

## Polygon Intel

- [Polygon Intel](${SITE}/polygon-intel): Live terminal with prices and spreads for crude (WTI, Brent, WCS), refining cracks, natural gas (Henry Hub, AECO), FX, rates, EIA balances and Kalshi and Polymarket odds. Three insights on every series (range, trend, one-month outlook) and a dashboard built from the topics each user picks. Free during early access; sign up at ${SITE}/intel/login.

## Research notes

${postLines.join('\n')}

## The Desk (explainers)

${deskLines.join('\n')}

## About

- [About Polygon Digital](${SITE}/about)
- [Terms](${SITE}/terms) · [Privacy](${SITE}/privacy) · [Disclaimer](${SITE}/disclaimer)
`
)
console.log(`wrote dist/sitemap.xml (${sitemap.length} URLs), dist/robots.txt, dist/llms.txt`)

console.log(`build-og-pages: ${count} page(s) generated`)
