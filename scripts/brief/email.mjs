// Turns a weekly brief (src/briefs/<date>.md) into an email and, with a key,
// creates it in Buttondown.
//
//   node scripts/brief/email.mjs src/briefs/2026-12-08.md            print the email (dry run)
//   BUTTONDOWN_API_KEY=... node scripts/brief/email.mjs <file> --draft   create a Buttondown draft
//   BUTTONDOWN_API_KEY=... node scripts/brief/email.mjs <file> --send    send to all subscribers now
//
// The GitHub Action .github/workflows/weekly-brief.yml runs the --draft form when a
// new brief lands on main. You read the draft in Buttondown and press Send.

import { readFileSync } from 'node:fs'
import { basename } from 'node:path'

const SITE = 'https://polygond.com'
const [file, flag] = process.argv.slice(2)
if (!file) {
  console.error('usage: node scripts/brief/email.mjs src/briefs/<date>.md [--draft|--send]')
  process.exit(1)
}

const text = readFileSync(file, 'utf8')
const slug = basename(file, '.md')
const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
const meta = {}
for (const line of (fm?.[1] || '').split(/\r?\n/)) {
  const i = line.indexOf(':')
  if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["'](.*)["']$/, '$1')
}
const webUrl = `${SITE}/brief/${slug}`

let body = text.slice(fm ? fm[0].length : 0)
  // site-relative links become absolute so they work in an inbox
  .replace(/\]\(\//g, `](${SITE}/`)
  .replace(/href="\//g, `href="${SITE}/`)
  // the page's styled paragraphs become plain email paragraphs
  .replace(/<p class="brief-lede">([\s\S]*?)<\/p>/g, '$1')
  .replace(/<p class="disclaimer">([\s\S]*?)<\/p>/g, '*$1*')
  .trim()

body =
  `![Polygon Digital weekly brief](${SITE}/og/brief/${slug}.png)\n\n` +
  body +
  `\n\n---\n\n[Read this brief on the web](${webUrl}) · [All research notes](${SITE}/blog)\n`

const subject = meta.title || `Polygon Digital weekly brief, ${slug}`

if (!flag) {
  console.log(`Subject: ${subject}\n\n${body}`)
  process.exit(0)
}

const key = process.env.BUTTONDOWN_API_KEY
if (!key) {
  console.log('BUTTONDOWN_API_KEY is not set: nothing sent. Add it as a repository secret to turn this on.')
  process.exit(0)
}

const status = flag === '--send' ? 'about_to_send' : 'draft'
const res = await fetch('https://api.buttondown.com/v1/emails', {
  method: 'POST',
  headers: { Authorization: `Token ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ subject, body, status }),
})
const out = await res.text()
if (!res.ok) {
  console.error(`Buttondown refused the email (${res.status}): ${out.slice(0, 500)}`)
  process.exit(1)
}
console.log(`Buttondown: created ${status} "${subject}"`)
