# Routine: research note (Tuesday and Friday 07:00)

Follow `autopilot/routines/_common.md` first. This is the flagship. Take the time
to get it right: a thin note is worse than no note.

## Goal
Publish one research note at `src/posts/<slug>.md` with at least 2 original
charts and 5 sources, and queue its Instagram carousel.

## Steps
1. **Pick the topic.** Read `research/signals.jsonl` and `research/calendar.json`.
   If the calendar has a planned topic for today, use it. Otherwise take the
   highest-scoring unused note candidate from the last 14 days, skipping a
   pillar that already had the last two notes. Mark its signals `"used": true`
   and record the pick in `research/calendar.json`.
2. **Research in depth.** At least 8 searches. Open primary sources (EIA, IEA,
   FERC, ISO reports, CER, AER, filings, earnings calls). Build a small table of
   every figure you intend to use: value, unit, date, source URL. For company
   financials use the keyless SEC tools described in `autopilot/README.md` if
   available in this environment.
3. **Form a thesis.** One sentence that a smart reader could disagree with. If
   you cannot write it, pick another topic.
4. **Make the charts.** Write the chart specs to `research/charts/<slug>.json`
   (an array of `{title, subtitle, source, note, spec}`) and run
   `node scripts/charts/svg.mjs research/charts/<slug>.json` to get the
   `<figure class="fig">` blocks. Chart titles state the finding. One emphasised
   element per chart. Every plotted value must be in your figure table.
5. **Write the note** to the structure in `EDITORIAL.md` section 2. Match the
   markup of `src/posts/the-gas-behind-the-boom.md` (article-dek, lead,
   stat-band, cite superscripts, refs list, disclaimer). Frontmatter must include
   `pillar`. 1,200 to 2,000 words. Link to at least one earlier Polygon note
   where it is relevant.
6. **Cover art and share cards.** Follow sections 3 and 4 of
   `.claude/skills/post/SKILL.md` (the house `/post` workflow): slug naming
   ("the-<two-or-three-words>"), the reader it is written for, a monochrome
   cover component registered in `src/lib/covers.jsx`, and the OG motif in
   `scripts/build-og-images.mjs`. Then run `npm run cards`. Where that file and
   this routine differ, this routine wins on pillar, charts (use the chart kit),
   length and sources.
7. **Queue the carousel** (6 to 8 slides) per `autopilot/routines/instagram.md`,
   with `"note": "<slug>"` and `publish_at` today at 12:00 local.
8. Run `npm run ig`, then `npm run check`, then `npm run check:post -- <slug>`,
   then `npm run build` to prove the site still builds. Commit per `_common.md`.
