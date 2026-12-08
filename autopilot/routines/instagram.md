> **Switched off on 2026-12-07 at the owner's request.** No routine queues Instagram posts and `instagram.yml` no longer runs on a schedule. Kept for reference only.

# Routine: Instagram specs

Follow `autopilot/routines/_common.md` first. This file is used two ways: as a
reference by the daily research and note routines, and as its own run on Saturday (best
chart of the week) and Sunday (week in energy).

The thinking is in `autopilot/GROWTH.md`: one fact, seen from the profile grid.

## What to queue on which day
| Day | kind | Format | Built from |
|---|---|---|---|
| Every day | `note` | carousel, 6 to 8 slides, opening with `headline` | The research note published that morning |

Since December 2026 a note ships every day, so the daily note carousel is the
Instagram post. The other kinds below (`trend`, `evergreen`, `week`) are kept
for manual use and are not queued by the scheduled run.

| Kind | Format | Built from |
|---|---|---|
| `trend` | `headline` single | The day's top scoring story (below) |
| `evergreen` | `ranking` or `chart` single | The best data from this week's notes |
| `week` | carousel, 6 slides, pillar `week` | Cover, one `number` slide for each of the 5 numbers in `research/weekly/`, then `cta` |

## Picking the trend
List the stories from the last 24 hours (72 on a Monday). Score each 0 to 2 on:
would someone outside energy care; is there a known company, person or place; is
there a sourced number; does it fit one of the four pillars; would someone send
it to a colleague. Queue the top story if it scores 7 or more. Otherwise queue an
`evergreen` ranking or chart. Report what happened, not what the price will do.
No crash language, no gossip, nothing about anyone's private life.

## Approval
Never add `approved` to a spec and never run `ig:approve`: only a person approves.
A `trend` post dated up to `config.trend_approval_until` is not posted without it.
End your run report with each held post: its id, headline, caption and source
links, and the line "Reply approve to publish".

## The spec
Write `social/queue/<id>.json` where `<id>` is `YYYY-MM-DD-<short-slug>`:

```json
{
  "id": "2026-12-08-henry-hub-480",
  "publish_at": "2026-12-08T12:00:00-07:00",
  "kind": "trend",
  "format": "single",
  "pillar": "oil-gas",
  "note": "optional-post-slug",
  "source": "EIA",
  "caption": ["line 1", "line 2", "line 3", "line 4"],
  "hashtags": ["#naturalgas", "#LNG", "#energy"],
  "slides": [ { "type": "number", "value": "$4.80", "label": "...", "context": "..." } ]
}
```

Slide types and their fields (limits are enforced by `npm run check`):
- `cover`: `kicker`, `title`, optional `stat {value, label}`, `dek`
- `headline`: `title` (a full sentence a stranger understands, 60 chars max,
  with a known name or a number), `sub` (70 max), optional `photo`
- `number`: `value` (10 chars max), optional `unit` word on its own line
  (such as "gigawatts"), `label`, `context`
- `ranking`: `title`, `subtitle` (unit and period), `items` (up to 5 of
  `{value, label}`, label 22 chars max)
- `chart`: `title` (the finding), `subtitle` (unit and period), `chart` (a spec
  for `scripts/charts/svg.mjs`: `hbar`, `bar` or `line`, with one `highlight`)
- `stats`: `title`, `items` (up to 4 of `{value, label}`), `highlight`
- `text`: `heading`, `body` (360 chars max)
- `cta`: `title`, `line`
Any slide may carry its own `source`.

`photo` is a file name from `social/photos/` that is listed in `credits.json`.
Use one only if it fits the story. Never download an image or use one that is not
already listed there; without a photo the headline layout works on its own.

## Rules
- A carousel tells the note's argument in order: cover, why now, the chart, the
  numbers, what it means, what would change our view, cta.
- Every number on a slide appears in the note or idea-bank entry it came from,
  with its source.
- Caption: exactly 4 short lines, human voice, no em dashes, no emoji. Use the
  UTC offset for America/Edmonton that applies on that date in `publish_at`.
- After writing specs run `npm run ig` and look at the PNGs in
  `public/ig/<id>/`. If text is cut off or overlaps, shorten it and render
  again with `node scripts/ig/render.mjs social/queue/<id>.json --force`.
- Hashtags: 3 to 5 from the list in `EDITORIAL.md`. The first caption line holds
  the hook and the words someone would search for.
- On carousels, the last slide gives a reason to send it to someone.
