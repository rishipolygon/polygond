# Polygon Digital: brand and identity (v2)

This file is the source of truth for how Polygon Digital looks, sounds and
behaves. Every automated run reads it before writing or designing anything.

## 1. The shift

| | v1 (2025 to 2026) | v2 (from December 2026) |
|---|---|---|
| What it is | A personal blog breaking down whatever moved markets | A research platform on the physical economy behind AI |
| Coverage | Anything: crypto, AI models, credit, macro | Oil, gas, power, grids and AI infrastructure. Nothing else |
| Cadence | Whenever there was time | Two research notes a week, a daily Instagram post |
| Production | Manual | Automated research, drafting, charting and publishing, with a human veto |

## 2. Positioning

**One line:** Polygon Digital researches the energy behind intelligence.

**Descriptor (site header, bios):** Research on oil, gas, power and the
infrastructure of AI.

**The thesis that ties the coverage together:** AI is a physical industry. Every
model runs on chips, every chip runs on power, and most new power runs on
molecules. The value, the bottlenecks and the mispricings sit in that chain:
wellhead, pipeline, turbine, substation, data center. We cover the chain end to
end, with numbers.

**Who it is for:** energy and infrastructure investors, analysts at producers,
utilities and developers, and operators who want the AI demand story told in
megawatts and Bcf/d, not in hype.

**What makes it different:**
1. **Units, not adjectives.** Every claim is tied to a number with a unit and a source.
2. **The whole chain.** Most outlets cover AI or energy. We cover the link.
3. **A Western Canada lens.** Calgary-based. AECO, AESO, the WCSB, LNG Canada and
   Alberta's data center push get covered as first-class stories, not footnotes.
4. **Charts first.** If a note has no original chart, it is not a Polygon note.

## 3. Coverage pillars

Every piece carries exactly one primary pillar tag (and optional secondary tags).

| Tag | Pillar | Typical subjects |
|---|---|---|
| `oil-gas` | Oil and Gas | Crude balances, OPEC+, shale productivity, Henry Hub, AECO, LNG trains, midstream, rig counts, M&A |
| `power` | Power and Grid | Load growth, interconnection queues, capacity auctions (PJM, ERCOT, AESO), gas turbines, nuclear and SMRs, transmission |
| `ai-infra` | AI Infrastructure | Data center pipelines in GW, hyperscaler capex, chips to megawatts, cooling, behind-the-meter generation |
| `capital` | Capital and Policy | Deals, project finance, permitting, tariffs, rates, earnings of the companies in the chain |

## 4. Voice

- Conviction with receipts. State the view in the first paragraph, then prove it.
- Plain English. Define a unit the first time it appears (Bcf/d, GW, $/MMBtu).
- Short sentences. No throat clearing, no "in today's fast-paced world".
- Always give the range when forecasts disagree, and say whose number is whose.
- Say what would make us wrong.
- **Never use em dashes (U+2014)** anywhere in rendered content, captions or
  image text. Use commas, colons, periods or parentheses. En dashes in numeric
  ranges (2024–2026) are fine. The validator rejects em dashes.
- No emoji in posts or carousels. At most one in an Instagram caption, and only
  if it carries information (for example a flag).
- No financial advice language: never "buy", "sell", "price target". We describe
  and explain. Every note ends with the standard disclaimer line.

## 5. Visual identity

The thinking behind these rules is in `DESIGN.md`: show the work.
Black, white and grey only. No accent colour on the site, slides or charts.
Emphasis comes from size, weight and contrast.

| Token | Value | Use |
|---|---|---|
| Page | soft grey | Website background, with white cards for content |
| Text | `#18181b` | What matters on the website |
| Supporting | `#52525b` | Secondary text on the website |
| Ink | `#0B0C0E` | Instagram slide background |
| Paper | `#F5F4F1` | Text and the emphasised data point on slides |
| Muted | `#8E9095` | Secondary text and labels on slides |

**Type:** Plus Jakarta Sans everywhere, medium weight for headlines and big
numbers, regular for body text.

**Mark:** the existing nested hexagon. On Instagram it sits bottom left at 44 px with
the wordmark `POLYGON DIGITAL`.

**Pillar labels** (small uppercase labels, never icons):
`OIL & GAS` · `POWER` · `AI INFRA` · `CAPITAL`

## 6. Chart rules

1. One message per chart. The title states the finding, not the topic:
   "Data centers will burn more gas than Mexico imports" beats "US gas demand".
2. Subtitle states the unit and the period.
3. No colour. The one series that makes the point is solid, the rest are faded.
4. No 3D, no pies, no dual axes, no legends if direct labels fit.
5. Source line under every chart, in small uppercase: `SOURCE: EIA STEO, DEC 2026`.
6. Every number in a chart must also appear in the note's source list.

## 7. Instagram system

- Canvas 1080 x 1350 (4:5). Dark ink background (the one deliberate difference
  from the light website). 72 px safe margin.
- The cover is a headline a stranger understands, readable from the profile grid
  (see `GROWTH.md`). Photos are black and white and only ones we may use.
- Formats (templates live in `scripts/ig/templates.mjs`):
  - **Headline:** the daily trend post, with or without a photo.
  - **Ranking:** a short list people save and send.
  - **Number:** one big figure, one line of context, source.
  - **Chart:** a headline finding plus one chart.
  - **Breakdown carousel:** 5 to 8 slides: cover, context, chart, stats, what it means, what would change our mind, follow.
  - **Week in energy carousel:** Sundays: 5 numbers from the week, one slide each.
- Every slide carries the pillar label top left, a slide counter top right, the
  mark and wordmark bottom left, and the source bottom right. The handle appears
  on the closing slide.
- Captions: 4 short lines in a human voice, then 3 to 5 hashtags from the
  approved list in `EDITORIAL.md`.

## 8. Website

Polygon Digital is a research platform, not a news site, and the homepage says
so plainly:
1. **Hero.** One plain headline ("Energy, power and AI infrastructure"), two
   sentences on what the platform is, and a soft grey glow behind it. The hero
   is the only place for decoration. No tickers, hover widgets or scrolling tape.
2. **Research notes**: they are the product, and the only place our own
   views are published. There is no daily brief.
3. Subscribe.

Copy rule: simple words a newcomer understands. No invented jargon ("the
chain", "narratives", "signals detected").
