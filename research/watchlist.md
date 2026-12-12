# Watchlist: the Canadian power, data-centre and deal network

What the people who shape this conversation in Canada track, and how each run
checks it. Read by `routines/daily-research.md` step 1b (and so by every
research-note run). Their posts are leads, never sources: a figure from a post
goes in a note only after we open the primary document behind it.

Added 2026-12-11. Revisit monthly: add people who keep showing up, drop people
who go quiet.

## 1. People and where to read them

LinkedIn blocks automated reading, so we read their posts three legitimate ways:
(a) their own mirrors (Substack RSS, podcasts), (b) LinkedIn's own email alerts
in the owner's inbox (`from:updates-noreply@linkedin.com "recently posted"`,
plus `newsletters-noreply@linkedin.com`), when a Gmail tool is available in the
run, and (c) web search on the person and the topic. Never scrape linkedin.com.

| Who | Role | Read via | What they push |
|---|---|---|---|
| Ian Nieboer | MD, Head of Power and Energy Transition Intelligence, Enverus (Calgary) | RSS `https://onenergy.iannieboer.com/feed` (mirrors his LinkedIn posts and "Coffee Chats" live show) | Speed to power, interconnection as the asset, buy-versus-build gas (deals vs about $2,400/kW new build), Alberta gas at $2/GJ "digitally refined" into inference, large-load ride-through, his "Energy Axioms" |
| Graham Bain | Principal Analyst, Enverus; Coffee Chats co-host | Enverus Innovation Underground series, Nieboer feed | Behind-the-meter power, CCUS, geothermal |
| Carson Kearl | Lead data centre analyst, Enverus | News quotes, Enverus newsroom | Alberta queue vs peak, gas infrastructure limits, cost per GW |
| Graeme Harrison | CEO, Simply Silicon; Augur VC | News, The Hub, Calgary Tech newsletter | Speculative data centre bubble, stranded projects, urban inference in district energy plants |
| Dan Chapman | Co-founder, Simply Silicon; Augur VC | LinkedIn alerts, news | Called the "Alberta data centre bubble" early; data sovereignty for downtown enterprise |
| Jason Doering | Ex-AESO grid engineer | RSS `https://jasondoering.substack.com/feed` | Reliability, inverter-based resource rules, REM market redesign, transmission policy, "electricity as the AI kill switch" |
| Blake Shaffer | Economist, UCalgary Electricity Centre | News, Bluesky, The Hub | Data centres and bills ("numerator and denominator"), timing of load, emissions of off-grid gas |
| Andrew Leach | Economist, UAlberta | News | Scepticism on announced projects |
| Wish Bakshi | AQ Energy | News | "Bragawatts": queue capacity that will never be built |
| Scott Luft | Ontario electricity analyst | RSS `https://coldair.substack.com/feed` | Ontario rates by customer class, OPG and Darlington performance, IESO procurement prices |
| Josh Schertzer | CEO, Beacon AI Centers | LinkedIn alerts, news | 4.5 to 4.9 GW Alberta plan, spare grid capacity now vs self-generation by 2029 to 2030 |
| ARC Energy Ideas (Jackie Forrest, Peter Tertzakian) | Podcast, Calgary | Podcast feed, arcenergyinstitute.com | Gas demand from data centres, Meta Sturgeon, opposition to data centres |
| McCord Investments | Canadian data centre power tracker | `https://www.mccordinvestments.com/dispatch` | Month-over-month changes to the AESO list, province pages |
| Pembina Institute | Think tank | pembina.org | Bill impact of data centres (Meta campus $270 to $460 a year, 2027 to 2031) |

## 2. The series they all watch (check on each release)

| Series | Where | Cadence | Why it matters |
|---|---|---|---|
| AESO Connection Project List, data centre entries | aeso.ca | Monthly | Queue (about 20 to 28 GW by edition) vs a 12.4 to 12.8 GW peak; how many entries move or drop |
| AESO large load allocation (1,200 MW interim; Phase 2) | aeso.ca | On news | 970 MW Greenlight/Meta, 230 MW Keephills; Phase 2 rules |
| AESO pool price, supply cushion, Long-term Outlook | aeso.ca, ets.aeso.ca | Daily / annual | Pool about $32/MWh in 2026; LTO has data centres at 4 GW by 2032 |
| MSA quarterly wholesale report, forward curve | albertamsa.ca | Quarterly | Cal 29 and Cal 30 forwards rose on data centre news ($75.25 and $83.00 in Q2 2026) |
| Alberta Data Centre Regulation, Bill 42, AUC decisions | alberta.ca, AUC | On news | Bring-your-own-generation rules, 2% hardware levy (1% if self-generating) |
| AECO gas price | CER, NGX | Daily | The input to Alberta's on-site gas power pitch |
| IESO Annual Planning Outlook, large computational load rules | ieso.ca | Annual / on news | Data centres 8.6% of Ontario 2050 demand |
| Hydro-Québec data centre tariff, Régie file R-4333-2026 | regie-energie.qc.ca | On decision | Proposed about 13 cents/kWh for loads above 5 MW |
| CER Canada's Energy Futures | cer-rec.gc.ca | Annual | 12 GW of Canadian data centre load by 2050 in the Higher scenario |
| Gas turbine prices and slots, new-build $/kW vs plant deals | Company filings, Enverus | On news | Buy-versus-build gap |

## 3. Deal flow

Read on every daily-research run (step 1c) and logged in `research/deals.jsonl`
per `research/deals.md`. These are where we hear about a deal first. The
numbers always come from the press release or filing behind it.

| Source | Read via | What to pull |
|---|---|---|
| BOE Report | RSS `https://boereport.com/feed/`; web search `site:boereport.com acquisition OR acquire OR sale OR disposition` for the window | Western Canadian asset and corporate deals, dispositions, tuck-ins, closings, strategic reviews. Also picks up Reuters wire copy on US deals |
| Company newswires | Web search on Newswire.ca and GlobeNewswire for `acquisition` with `boe/d` in the window | The release itself: price, production, liquids weighting, 2P, net debt, the company's own per-boe metrics |
| SEDAR+ and EDGAR | sedarplus.ca material change reports; EDGAR 8-K (keyless SEC tools in `autopilot/README.md`) | Material deals: final terms, financing, closing |
| Investor decks | The buyer's investor relations page | Type curves, inventory, the buyer's stated metrics and strip assumptions |

What we look for, as a buyer or seller would: the price per flowing boe/d and
per 2P boe against other deals in the same play, adjusted for liquids
weighting and the strip on the day; who is consolidating which play; and where
asset values sit against new drilling.

## 4. Our angle against theirs

They argue policy and queues. We price the arbitrage: what Alberta gas is worth
burned in an on-site turbine against pool price and against US hubs (a data
centre spark spread), which queue megawatts are contracted versus drawing,
the forward curve against queue events, and what a data centre pays for power
province by province. When a post from this list moves the conversation, the
idea bank entry should say what the trader's version of that story is.
