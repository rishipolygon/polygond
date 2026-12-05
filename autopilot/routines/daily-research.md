# Routine: daily research (weekdays 06:00)

Follow `autopilot/routines/_common.md` first.

## Goal
The research note is the product. This run does the daily groundwork that makes
Tuesday's and Friday's notes good, and keeps Instagram fresh:
1. **Idea bank** (`research/signals.jsonl`): what we learned today, scored, so
   the note routine has strong topics and sourced figures to start from.
2. Today's Instagram post, queued.

There is no daily brief and no news page. Nothing written by this run is published as Polygon
analysis: our own views appear only in research notes.

## Steps
1. Research the last 24 hours (72 on a Monday) across the four pillars. Search
   the web for each of these and open the sources:
   - Oil and gas: crude and gas price drivers, OPEC+, EIA weekly petroleum and
     storage reports, LNG feedgas and new trains, rig counts, AECO and Western Canada.
   - Power: load forecasts, capacity auctions, interconnection, turbine and
     transformer supply, nuclear and SMR decisions, ERCOT, PJM and AESO events.
   - AI infrastructure: data center announcements with a stated MW or GW figure,
     hyperscaler capex, on-site generation deals, chip power draw.
   - Capital and policy: M&A, project finance, permitting, tariffs, earnings
     from producers, pipelines, turbine makers, utilities and data center builders.
2. **Feed the idea bank.** Append one JSON line per finding worth remembering to
   `research/signals.jsonl`, scored with the rubric in `EDITORIAL.md`:
   `{"date","title","pillar","score","number","source_url","note_candidate":score>=7,"used":false}`.
   Write `title` as the angle a note could take, not as the news headline.
   Where a finding adds to a note already planned in `research/calendar.json`,
   also append the figure and its source URL to `research/notes/<slug>.md` so
   the note routine starts with a figure table.
3. Queue today's Instagram post in `social/queue/` following
   `autopilot/routines/instagram.md` (Mon, Wed and Thu: the trend post, `kind: "trend"`,
   which waits for approval. On Tue and Fri the research note routine queues the carousel instead, so
   queue nothing here on those days).
4. Run `npm run ig` to render, then `npm run check`, then commit per `_common.md`.
