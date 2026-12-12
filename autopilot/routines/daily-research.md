# Routine: daily research (weekdays 06:00)

Follow `autopilot/routines/_common.md` first.

## Goal
The research note is the product. This run does the daily groundwork that makes
Tuesday's and Friday's notes good:
1. **Idea bank** (`research/signals.jsonl`): what we learned today, scored, so
   the note routine has strong topics and sourced figures to start from.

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
   - Capital and policy: M&A (logged in step 1c), project finance, permitting,
     tariffs, earnings from producers, pipelines, turbine makers, utilities and
     data center builders.
1b. **Sweep the Canadian network** in `research/watchlist.md`. Read the RSS
   feeds it lists for posts since the last run; if a Gmail tool is available,
   search the owner's inbox for LinkedIn post alerts from the people listed
   (`from:updates-noreply@linkedin.com newer_than:2d`) and read the snippets;
   check each series in section 2 that has a release due. Never scrape
   linkedin.com. A post is a lead: open the primary source before any figure
   enters the idea bank, and add `"via": "<person>"` to signals that came from
   the network so we can see whose agenda we are following. Where they argue
   policy, write the trader's angle (section 4) into the signal `title`.
1c. **Log the deal flow.** Read the BOE Report feed and run the deal searches
   in `research/watchlist.md` section 3 for the window. For every deal that
   meets the bar in `research/deals.md`, open the press release or filing and
   append one line to `research/deals.jsonl` with the fields and rules in that
   file. Log a deal even if it never becomes a note. Then check the log:
   - If this deal is the third or more in the same `play` and `segment` in the
     last 90 days, or its `ev_mm` is 1,000 or more, add a signal in step 2
     whose `title` is the comparison (for example "Montney buyers are paying
     $X per flowing boe, Y% above last spring's deals") and whose `number`
     gives the range of `per_flowing_boe` across those deals. Score it with the
     rubric; a sourced comp set counts as a sourced number.
   - A closing, amendment or termination of a logged deal is a new line, not
     a new signal, unless the terms changed.
2. **Feed the idea bank.** Append one JSON line per finding worth remembering to
   `research/signals.jsonl`, scored with the rubric in `EDITORIAL.md`:
   `{"date","title","pillar","score","number","source_url","note_candidate":score>=7,"used":false}`.
   Write `title` as the angle a note could take, not as the news headline.
   Where a finding adds to a note already planned in `research/calendar.json`,
   also append the figure and its source URL to `research/notes/<slug>.md` so
   the note routine starts with a figure table.
3. Instagram is switched off: queue nothing in `social/queue/`.
4. Run `npm run check`, then commit per `_common.md`.
