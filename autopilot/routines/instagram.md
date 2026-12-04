# Routine: Instagram specs

Follow `autopilot/routines/_common.md` first. This file is used two ways: as a
reference by the daily research and note routines, and as its own run on Saturday (best
chart of the week) and Sunday (week in energy).

## What to queue on which day
| Day | Format | Built from |
|---|---|---|
| Mon, Thu | `number` single | Today's top idea-bank finding with a clean headline figure |
| Wed | `chart` single | An idea-bank finding with plottable data (3 to 8 points) |
| Tue, Fri | carousel, 6 to 8 slides | The research note published that morning |
| Sat | `chart` single | The best chart from this week's notes |
| Sun | carousel, 6 slides, pillar `week` | Cover, then one `number` slide for each of the 5 numbers of the week from `research/weekly/`, then `cta` |

## The spec
Write `social/queue/<id>.json` where `<id>` is `YYYY-MM-DD-<short-slug>`:

```json
{
  "id": "2026-12-08-henry-hub-480",
  "publish_at": "2026-12-08T12:00:00-07:00",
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
- `number`: `value` (10 chars max, include the unit), `label`, `context`
- `chart`: `title` (the finding), `subtitle` (unit and period), `chart` (a spec
  for `scripts/charts/svg.mjs`: `hbar`, `bar` or `line`, with one `highlight`)
- `stats`: `title`, `items` (up to 4 of `{value, label}`), `highlight`
- `text`: `heading`, `body` (360 chars max)
- `cta`: `title`, `line`
Any slide may carry its own `source`.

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
