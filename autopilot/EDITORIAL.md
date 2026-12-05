# Editorial system

How research turns into published work, every day, without a human pushing it.
Read with `BRAND.md`.

## The weekly rhythm (all times America/Edmonton)

| Day | 06:00 Research | 07:00 Website | 12:00 Instagram |
|---|---|---|---|
| Mon | Idea bank | None | **Number** post |
| Tue | Idea bank | **Research note #1** | **Breakdown carousel** of note #1 |
| Wed | Idea bank | None | **Chart** post |
| Thu | Idea bank | None | **Number** post |
| Fri | Idea bank | **Research note #2** | **Breakdown carousel** of note #2 |
| Sat | None | None | **Chart** post (best chart of the week) |
| Sun | Weekly review and planning | None | **Week in energy carousel** |

Output per week: 2 research notes, 7 Instagram posts.

## 1. Daily research (Mon to Fri)

Polygon is a research platform, not a news site. The research note is the
product. There is no daily brief and no news page. The weekday run does groundwork:

- **Idea bank** (`research/signals.jsonl`, internal): each day's findings, scored
  (below), with the figure and source. Research notes are picked from it.

**Score (0 to 10):** `materiality` (0 to 4: does it move a balance, a price
or a capex plan?) + `novelty` (0 to 3: is it not already consensus?) +
`chartability` (0 to 3: is there data we can plot?). 7 or more is a note candidate.

## 2. Research notes (Tue and Fri)

The flagship. 1,200 to 2,000 words. File: `src/posts/<slug>.md`.

**Picking the topic:** the highest-scoring unused note candidate from the last 14
days in `research/signals.jsonl`, rotating pillars so no pillar runs three notes in
a row. `research/calendar.json` records what was picked, so it is never repeated.

**Required structure**
1. Frontmatter: `title`, `date`, `summary`, `tags` (primary pillar first), `pillar`.
2. `article-dek` paragraph: the setup in 2 to 3 sentences.
3. `lead` paragraph: "Our thesis in one sentence: ..."
4. A `stat-band` of 3 to 4 headline numbers with citations.
5. 3 to 5 `##` sections, each answering a question a reader would ask.
6. **At least 2 original charts**, made with `scripts/charts/svg.mjs` and embedded
   as `<figure class="fig">` blocks (title, subtitle, SVG, source line).
7. A "What would change our view" section.
8. A "What to watch" list: 3 to 5 dated catalysts.
9. Numbered sources, each cited in the text with `<sup class="cite">`.
10. The closing disclaimer line: *This note is research and commentary, not investment advice.*

**Sourcing rules**
- Primary sources first: EIA (STEO, Natural Gas Monthly, Electric Power Monthly),
  IEA, FERC, NERC, ISO and RTO reports (PJM, ERCOT, CAISO, AESO), CER and AER
  for Canada, company filings and earnings calls, Baker Hughes, CME settlements.
- Reputable secondary sources (Reuters, Bloomberg, FT, WSJ, S&P Global, Wood
  Mackenzie, BNEF) are allowed when the figure is attributed to them by name.
- Never invent a number. If a figure cannot be sourced, it does not go in.
- Every figure in a chart is traceable to a numbered source.
- Use the most recent data available and state its date.

## 3. Instagram

Generated from the same research, so the feed and the site always agree.

- Specs are JSON files in `social/queue/YYYY-MM-DD-<slug>.json` (schema in
  `scripts/ig/README.md`). `npm run ig` renders them to PNGs in
  `public/ig/<id>/` and the site deploy hosts them at
  `https://polygond.com/ig/<id>/NN.png`. That is the URL the Instagram API pulls from.
- The publish workflow posts each spec on its `publish_at` date and logs it in
  `social/published.json`.
- **Caption format:** exactly 4 lines in a human voice, no em dashes, then a blank
  line, then "Full note at polygond.com" (on note carousels), then hashtags.
- **Approved hashtags (choose 3 to 5, the platform limit is 5):** #energy #oilandgas #naturalgas #LNG
  #powergrid #datacenters #AIinfrastructure #energytransition #electricity
  #crudeoil #utilities #nuclear #Alberta #energymarkets #infrastructure
  #AI #investing

## 4. Weekly review (Sunday)

- Score the week: notes shipped, IG posts shipped, any failed runs (from
  `social/published.json` and git log).
- Write `research/weekly/YYYY-Www.md`: the 5 numbers of the week (which become the
  Sunday carousel), the 2 note topics planned for the coming week, and the
  pillar balance.
- Update `research/calendar.json` with the plan.

## 5. Quality gate (automated, before every commit)

`npm run check` must pass. It fails the run if any of these hold:
- an em dash in any post, headline, caption or slide text
- a research note with fewer than 2 charts or fewer than 5 sources
- a citation number with no matching source, or a source never cited
- missing frontmatter fields, or a date in the future
- an Instagram spec whose slide count or text lengths break the template limits

A run that fails the gate commits nothing and records why in `research/runlog.md`.

## 6. The human veto

Rishi is never required, but can always step in:
- **Kill switch:** set `"paused": true` in `autopilot/config.json` and every routine
  stops publishing (research still runs and lands in `research/`).
- **Modes:** `"mode"` in the config is `local` (commit on the branch, never
  push: the pre-launch setting), `review` (open a pull request, merging it
  publishes) or `publish` (push to `main`, fully hands-off).
- **Veto a post:** delete its file or its queue spec before its publish time.
