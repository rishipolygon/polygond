# Routine: the weekly brief (Monday 06:00, America/Edmonton)

Follow `autopilot/routines/_common.md` first.

The brief is released **every Monday** and covers the week that just ended
(Monday to Sunday). Never publish a brief before the week it covers is over.
One brief per Monday: if `src/briefs/<today>.md` already exists, stop.

## Steps
1. Read the notes published in the last seven days (`src/posts/`, by `date`) and
   the signals in `research/signals.jsonl` dated in that week.
2. Pick the three changes that mattered most for analysts, trade desks and CEOs
   in energy and AI power. Prefer changes with a published note behind them.
3. Write `src/briefs/YYYY-MM-DD.md`, named with **today's (Monday's) date**:
   - front matter: `title` ("The weekly brief: <three short items>"), `date`
     (today), `issue` (previous issue + 1, or 1 if none), `summary` (two sentences).
   - `<p class="brief-lede">` with one line on what the brief is.
   - three items as `## 1. <Place or market>: <the claim>`, each with
     **What changed.**, **Why it matters.** (the mechanism: flows, who is forced
     to act, what is priced), **What to watch.** (a dated event) and a link to
     the note that carries the sources: `[Read the note: <name>](/blog/<slug>)`.
   - `## Numbers of the week` (five bullets), `## Dates to watch` (this week and
     next), then `<p class="disclaimer">` (information only, not investment advice).
   - Only figures that are in a published note or a sourced signal. No new
     unsourced numbers. One page. No hype, no em dashes.
4. Run `npm run og` (the brief's share card), then `npm run check` and `npm run build`.
5. Commit `Brief: issue N` and get it onto `main` per `_common.md`. On `main`,
   `.github/workflows/weekly-brief.yml` creates the Buttondown draft; the owner
   reviews it in Buttondown and presses Send.
