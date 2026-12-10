# Routine: Energy TLDR (weekday mornings, and Friday after the close)

Follow `autopilot/routines/_common.md` first. Where this file and `_common.md`
differ, this file wins for this routine.

The Energy TLDR is a deck of cards on Polygon Intel (`/intel?v=tldr`). One idea
per card, read in about two minutes. Two kinds:

- **daily**: the morning brief, every weekday before the Calgary open.
  File `src/tldr/daily/YYYY-MM-DD.json`, id `daily-YYYY-MM-DD`.
- **weekly**: the week in review, Fridays after the futures close.
  File `src/tldr/weekly/YYYY-MM-DD.json`, id `weekly-YYYY-MM-DD`.

The run's prompt says which kind to write. One deck per kind per day: if the
file for today already exists on `main`, stop and report that.

## Where the numbers come from

Every figure comes from one file, and only from that file:

    git fetch origin intel-archive
    git show origin/intel-archive:brief_input.json > /tmp/brief_input.json

It is a copy of the data on the terminal: live quotes, daily series (with the
prior close, a week ago and a month ago), the WTI, Brent and Henry Hub curves,
last week's and this week's open, high, low and close, EIA balances and storage,
prediction-market odds, and the headlines in the news card.

- Check `generated` at the top. If it is more than 6 hours old for a daily deck,
  or more than 12 hours old for a weekly deck, publish nothing and log why.
- Never write a number from memory, a web page or a headline's article. If a
  number is not in the file, leave it out. Do not compute new figures, with one
  exception: the difference or percent change of two numbers that are both in
  the file, and only if the result is itself in the file. If it is not, say the
  direction in words instead ("WTI fell", "the spread widened").
- A value marked `stale: true` is not used.
- Headlines: you have the title, the publisher and the link, not the article.
  Do not describe what an article says beyond its headline. Link only to URLs
  that are in the file's `news` list.

## What a deck is

A JSON file. Read `src/tldr/lessons/curve-shape.json` for the shape, and
`scripts/tldr/check.mjs` for the rules it enforces.

    { "id", "kind", "date", "title", "summary", "minutes": 2, "cards": [ ... ] }

Card kinds: `cover` (first), `stat` (one number: `value`, `unit`, `chg`,
`tone` up, dn or fl), `bars` (`rows` of label and value), `curve` (`points` of
label and value), `text` (with up to four `points`), `formula`, `flow`, `quiz`,
`links` (headlines), `end` (last). Every card has a short `kicker` and `title`;
`body` is one or two short sentences.

### Daily: 6 to 9 cards
1. `cover`: the title is the one thing that matters this morning, in plain words.
2. `stat`: WTI (live quote, change against the prior settle).
3. `stat` or `bars`: the Canadian angle. WCS differential, AECO, or USD/CAD,
   whichever moved or matters. Say which date a monthly value is for.
4. `curve` or `stat`: the shape of the WTI curve (use `curves.wti.months`, a few
   points, and the word "backwardation" or "upward sloping").
5. `stat` or `bars`: natural gas (Henry Hub, and storage on Thursdays and Fridays).
6. Optional `bars`: one more thing that moved (cracks, Brent-WTI, an energy stock).
7. Optional `text`: what is on the calendar today (EIA petroleum report on
   Wednesday, gas storage on Thursday; only events you are sure of).
8. `links`: three to five headlines from the file, the most relevant to a
   Canadian energy marketer. Canadian sources first when they are relevant.
9. `end`: one line, and `next` set to the id of a lesson that fits today's
   story (see `src/tldr/lessons/`).

### Weekly: 7 to 11 cards
The same idea for the week: `weeks.*.thisWeek` open, high, low and close for
WTI, Brent and Henry Hub; what the curve did (`weekAgo` against `settle`);
the differential and gas basis; the EIA balance; three to five headlines; and
`end` with a lesson.

## Voice
- For a commodity marketer in the Canadian energy sector. Flows, differentials
  and the curve first; no primer on what WTI is.
- Short sentences. One idea per card. No hype, no forecasts, no advice.
- Never use an em dash. The curve is "backwardated" or "upward sloping"; do not
  use any other term for an upward sloping curve.
- Say what moved and by how much, then why it matters to someone moving barrels
  or molecules. If you do not know why, do not guess.

## Steps
1. `git pull --ff-only`. Fetch the input file as above and check its age.
2. Write the deck.
3. Run the figure check. It must pass:

       node scripts/tldr/check.mjs --input /tmp/brief_input.json --deck <id>

   If it names a figure, fix the card (use the number from the file, or say it
   in words) and run it again. After three failed attempts, publish nothing.
4. Run `npm ci` if needed, then `npm run check` and `npm run build`.
5. Commit only the new deck file (and the run log line), message
   `Autopilot: Energy TLDR <kind> <date>`, and get it onto `main` per
   `_common.md`. The push deploys the site.
6. Report the deck title, its cards in one line each, and whether it reached `main`.
