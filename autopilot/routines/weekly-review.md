# Routine: weekly review and planning (Sunday 08:00)

Follow `autopilot/routines/_common.md` first.

1. Read the week's notes, `research/signals.jsonl`, `research/runlog.md` and
   `social/published.json`.
2. Write `research/weekly/YYYY-Www.md` with:
   - **Scorecard:** research days run (target 5), notes shipped (target 2),
     any failed runs and why.
   - **Five numbers of the week:** each with value, one line of context, source.
   - **Next week's two notes:** topic, thesis in one sentence, pillar, the data
     needed. Keep the four pillars balanced over any four week window.
   - **Calendar:** dated events next week worth a signal (EIA reports, OPEC+
     meetings, auctions, earnings from the chain watchlist).
3. **Write the weekly brief** `src/briefs/YYYY-MM-DD.md` (today's date). Copy the
   layout of `src/briefs/2026-12-08.md` exactly:
   - front matter: `title` ("The weekly brief: <three short items>"), `date`,
     `issue` (previous issue + 1), `summary` (two sentences).
   - three items as `## 1. <Place or market>: <the claim>`, each with
     **What changed.**, **Why it matters.** (the mechanism: flows, who is forced
     to act, what is priced), **What to watch.** (a date), and a link to the
     note that carries the sources. Only use figures that are in a published
     note or a sourced signal; never a new unsourced number.
   - `## Numbers of the week` (five), `## Dates to watch`, the disclaimer.
   - Readers are analysts, trade desks and CEOs: one page, no hype, no em dashes.
   Then run `npm run og` so the brief gets its share card. When this lands on
   `main`, `.github/workflows/weekly-brief.yml` creates the Buttondown draft.
4. Put the two planned notes in `research/calendar.json` under `planned` with
   their dates.
5. Run `npm run check`, commit and push. (Instagram is switched off: no carousel.)
