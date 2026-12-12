# Routine: research note (twice a day, 7am and 7pm Eastern)

Follow `autopilot/routines/_common.md` first. This is the flagship and it runs
every day: two research notes per day on polygond.com. Take the time to get it
right: a thin note is worse than no note.

## Goal
Publish one research note at `src/posts/<slug>.md` with at least 2 original
charts and 5 sources. Instagram is switched off: queue nothing in `social/queue/`.

## Steps
0. **Two slots a day.** Count the files in `src/posts/` whose `date:` is today
   (in `config.timezone`). Stop if there are already 2, or if there is 1 and the
   local time is before 15:00. When you stop, append
   `YYYY-MM-DD HH:MM | research-note | skipped, this slot is already published`
   to `research/runlog.md`, commit and push that line per `_common.md`.
1. **Scan the last 24 hours** (72 on a Monday) across the four pillars, as in
   steps 1 to 2 of `autopilot/routines/daily-research.md` (including the deal
   log in step 1c), and append what is worth keeping to `research/signals.jsonl`
   and `research/deals.jsonl`. This keeps the idea bank fresh now
   that the note runs daily.
1b. **Check what is trending.** Search for the stories getting the most coverage
   in the four pillars in the last 24 hours. Score each 0 to 2 on: would someone
   outside energy care; is there a known company, person or place; is there a
   sourced number; would someone send it to a colleague. Save the strong ones to
   `research/signals.jsonl`. Prefer a trending story that scores 6 or more and
   can carry a real thesis; otherwise use the idea bank. The second note of the
   day must be a different story and a different pillar from the first.
2. **Pick the topic.** Read `research/signals.jsonl` and `research/calendar.json`.
   If the calendar has a planned topic for today, use it. Otherwise take the
   highest-scoring unused note candidate from the last 14 days, skipping a
   pillar that already had the last two notes. Mark its signals `"used": true`
   and record the pick in `research/calendar.json`. Never repeat a topic an
   existing note in `src/posts/` already covers.
3. **Research in depth.** At least 8 searches. Open primary sources (EIA, IEA,
   FERC, ISO reports, CER, AER, filings, earnings calls). Build a small table of
   every figure you intend to use: value, unit, date, source URL. For a note
   about a deal or a play, pull every deal in that play from
   `research/deals.jsonl` and chart the price per flowing boe (or per kW, per
   MMcf/d) across them; re-open the source of each deal you plot. For company
   financials use the keyless SEC tools described in `autopilot/README.md` if
   available in this environment.
4. **Form a thesis.** One sentence that a smart reader could disagree with. If
   you cannot write it, pick another topic.
5. **Make the charts.** Write the chart specs to `research/charts/<slug>.json`
   (an array of `{title, subtitle, source, note, spec}`) and run
   `node scripts/charts/svg.mjs research/charts/<slug>.json` to get the
   `<figure class="fig">` blocks. Chart titles state the finding. One emphasised
   element per chart. Every plotted value must be in your figure table.
6. **Write the note** to the structure in `EDITORIAL.md` section 2. Match the
   markup of `src/posts/the-gas-behind-the-boom.md` (article-dek, lead,
   stat-band (3 or 4 real stats, never padded), cite superscripts, refs list, disclaimer). Frontmatter must include
   `pillar` and today's `date`. 1,200 to 2,000 words. Link to at least one
   earlier Polygon note where it is relevant.
7. **Cover art and share cards.** Follow sections 3 and 4 of
   `.claude/skills/post/SKILL.md` (the house `/post` workflow): slug naming
   ("the-<two-or-three-words>"), the reader it is written for, a monochrome
   cover component registered in `src/lib/covers.jsx`, and the OG motif in
   `scripts/build-og-images.mjs`. Then run `npm run cards`. Where that file and
   this routine differ, this routine wins on pillar, charts (use the chart kit),
   length and sources.
8. Run `npm run check`, then `npm run check:post -- <slug>`,
   then `npm run build` to prove the site still builds. Commit per `_common.md`.
