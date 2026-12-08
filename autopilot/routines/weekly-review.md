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
3. Do **not** write the weekly brief here. It is released on Monday by
   `autopilot/routines/weekly-brief.md`, after the week is over.
4. Put the two planned notes in `research/calendar.json` under `planned` with
   their dates.
5. Run `npm run check`, commit and push. (Instagram is switched off: no carousel.)
