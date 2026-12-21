---
title: "The backup switch: PJM's biggest contingency is now data centres leaving the grid, and the rules arrive after the load"
date: 2026-12-21
photo: File:Data centers in Ashburn.jpg
photo_alt: Low data centre buildings in Ashburn, Virginia, the largest data centre market on the PJM grid
photo_focus: 50% 50%
summary: On July 22 one transmission fault in Northern Virginia sent about 3,800 MW of data centre load onto backup power within about a minute, more than the 3,000 MW PJM holds as 30-minute reserve. Grid rules to stop it are coming, but NERC's minimum ride-through standard is not due for adoption until mid-2027 and PJM gives existing sites until January 2028. We think the load grows faster than the rules, so PJM and Dominion carry the risk themselves for at least the next year.
tags: power, ai-infra
pillar: power
---

<p class="article-dek">On July 22, 2026 a mechanical failure tripped a 230 kilovolt (kV) line in Northern Virginia. The fault cleared as designed, yet about 3,800 megawatts (MW) of data centre load disconnected from the grid and moved onto backup power, the largest event of its kind in PJM's history.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn2">2</a></sup> Last week NERC, which writes the grid's reliability standards, held its technical conference on how such loads should behave in a disturbance, and comments on its first computational load standards closed on December 17.<sup class="cite"><a href="#fn3">3</a></sup><sup class="cite"><a href="#fn6">6</a></sup></p>

<p class="lead">Our thesis in one sentence: through 2027 the largest single contingency on the PJM grid is a fleet of data centres flipping to backup power, the rules that would stop it bind existing sites only from January 2028, and Virginia's contracted pipeline alone exceeds all the computational load PJM counts today, so the grid operator and Dominion carry this risk in their own operations for at least another year.</p>

<div class="stat-band">
<div class="stat"><span class="stat-v">3,800 MW</span><span class="stat-l">Data centre load lost after one fault, July 22, 2026<sup class="cite"><a href="#fn1">1</a></sup></span></div>
<div class="stat"><span class="stat-v">3,000 MW</span><span class="stat-l">PJM's 30-minute reserve requirement<sup class="cite"><a href="#fn8">8</a></sup></span></div>
<div class="stat"><span class="stat-v">54.9 GW</span><span class="stat-l">Dominion's Virginia data centre pipeline<sup class="cite"><a href="#fn13">13</a></sup></span></div>
</div>

## What happened, in order

- **July 10, 2024:** A fault in Dominion's zone sends about 1,500 MW of data centre load onto backup power.<sup class="cite"><a href="#fn1">1</a></sup>
- **February 17, 2025:** A similar event. PJM puts it at about 1,500 MW; POWER magazine reports 1.8 gigawatts (GW).<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn3">3</a></sup>
- **July 2 and 3, 2026:** During a run of capacity emergency alerts, PJM issues Emergency Use of Back-Up Generator warnings, telling the market it may direct large loads onto their own generators. In the same month it requests a federal 202(c) emergency order to allow backup generator use.<sup class="cite"><a href="#fn10">10</a></sup>
- **July 22:** The third and largest event. A first wave of 2,970 MW disconnects, then 1,099 MW more about a minute later. PJM load falls from 99,984 MW to 96,205 MW.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn2">2</a></sup>
- **July 16 and August 1:** FERC orders NERC to file its first computational load standards by December 31, 2026.<sup class="cite"><a href="#fn3">3</a></sup> In Texas, ERCOT's ride-through rule for large computational loads takes effect on August 1.<sup class="cite"><a href="#fn11">11</a></sup>
- **September 8:** PJM proposes ride-through rules and calls July 22 "the third separate measurable event in the last two years".<sup class="cite"><a href="#fn4">4</a></sup>
- **November 16 and 17:** PJM files its tariff change (FERC docket ER27-522) and NERC files its standards petition (RD27-3).<sup class="cite"><a href="#fn3">3</a></sup>
- **December 15 to 17:** NERC holds its technical conference on ride-through; comments on its petition close on December 17.<sup class="cite"><a href="#fn6">6</a></sup><sup class="cite"><a href="#fn7">7</a></sup>

## Why does a data centre drop off a healthy grid?

Because it is built to protect its servers, not the grid. A data centre's power electronics watch the voltage at the fence. When a fault makes the voltage sag, even for a fraction of a second, the safest move for the servers is to switch to the uninterruptible power supply and then to diesel. Each site makes that choice on its own settings. When dozens of sites share the same transmission corridor, one fault becomes one simultaneous decision.

That is why the events scale with the market and not with the fault. The July 22 fault cleared correctly; nothing on the grid side was unusual. What changed between 2024 and 2026 was how much load was connected on the transmission corridors of Northern Virginia. PJM now estimates about 10 GW of computational load on its system.<sup class="cite"><a href="#fn3">3</a></sup>

<figure class="fig">
<p class="fig-title">One Virginia fault dropped more data centre load than PJM keeps in 30-minute reserve</p>
<p class="fig-sub">Megawatts of data centre load that switched to backup power after a single transmission fault, Dominion zone, against PJM&#39;s 30-minute reserve requirement</p>
<svg viewBox="0 0 700 270" role="img" aria-label="One Virginia fault dropped more data centre load than PJM keeps in 30-minute reserve. Megawatts of data centre load that switched to backup power after a single transmission fault, Dominion zone, against PJM&#39;s 30-minute reserve requirement" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">July 10, 2024 event</text><rect x="250" y="11.879999999999999" width="123.94736842105263" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="383.9473684210526" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">1,500 MW</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">February 17, 2025 event</text><rect x="250" y="65.88" width="123.94736842105263" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="383.9473684210526" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">1,500 MW</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">July 22, 2026, first wave</text><rect x="250" y="119.88" width="245.4157894736842" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="505.4157894736842" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">2,970 MW</text><text x="236" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">July 22, 2026, total</text><rect x="250" y="173.88" width="314" height="30.240000000000002" fill="currentColor"/><text x="574" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">3,800 MW</text><text x="236" y="247.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">PJM 30-minute reserve requirement</text><rect x="250" y="227.88" width="247.89473684210526" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="507.89473684210526" y="247.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">3,000 MW</text></svg>
<p class="fig-note">PJM puts each earlier event at about 1,500 MW; POWER magazine reports the February 2025 event as 1.8 GW. The July 2026 event came in two waves, 2,970 MW and 1,099 MW; PJM&#39;s net figure is about 3,800 MW. The 3,000 MW reserve requirement is the monitor&#39;s figure, which it calls an outdated two times the most severe single contingency.</p>
<figcaption>Source: PJM Inside Lines, August 11, 2026; Monitoring Analytics (PJM market monitor), RCSTF, January 28, 2026</figcaption>
</figure>

## Why is losing load a problem at all?

Grids are built for the opposite failure. PJM's reserve products exist because "generating units fail", in the words of its market monitor, and they are sized to the most severe single contingency, the largest unit or line the system could lose at once.<sup class="cite"><a href="#fn8">8</a></sup> The synchronized reserve rule is 1.3 times that contingency plus 190 MW, and the 30-minute requirement is 3,000 MW, which the monitor calls an outdated two times the largest contingency.<sup class="cite"><a href="#fn9">9</a></sup><sup class="cite"><a href="#fn8">8</a></sup>

Those reserves wait to add power. When load vanishes, the grid has too much power, and the job runs the other way: generators must back down fast. On July 22 Eastern Interconnection frequency rose to 60.092 hertz and the highest voltage reached about 1.138 per unit, nearly 14% above normal.<sup class="cite"><a href="#fn3">3</a></sup> PJM brought its balancing error back within limits in nine minutes, against a 30-minute NERC standard.<sup class="cite"><a href="#fn2">2</a></sup> It handled the event well. But the first wave alone, 2,970 MW, was about the size of the whole 30-minute reserve requirement, and the full event was about 27% larger, our arithmetic.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn8">8</a></sup> The biggest thing the operator must plan for is no longer a power plant tripping. It is customers leaving together.

There is a twist. PJM itself uses the same switch on purpose. In early July it warned it might direct large loads onto backup generation to protect the transmission system.<sup class="cite"><a href="#fn10">10</a></sup> The difference is control: a directed switch comes with notice, while July 22 came, in PJM's words, "without warning".<sup class="cite"><a href="#fn1">1</a></sup> The operator wants the option to send data centres to diesel. It cannot afford for them to go on their own.

## What do the new rules do, and when?

Three sets of rules are moving, at different speeds.

**PJM's tariff.** The filing requires a large computational load (at least 50 MW, with at least 25 MW behind power electronics) to stay connected for voltages between 0.90 and 1.10 per unit and frequencies between 58.8 and 61.2 hertz, and to ride through up to 1.20 per unit for one second.<sup class="cite"><a href="#fn3">3</a></sup> The September draft added that a site may cut power in proportion to voltage in a deeper sag but must restore at least 90% of its load within two seconds.<sup class="cite"><a href="#fn5">5</a></sup> PJM asked for a January 16, 2027 effective date. Sites already built or in the queue would generally have until January 16, 2028, or one year after they start operating, whichever is later.<sup class="cite"><a href="#fn3">3</a></sup>

**NERC's first standards.** The three standards filed in November cover interconnection studies and modelling data, operating data and communications, and protection and disturbance monitoring. They "would not prescribe specific ride-through performance parameters".<sup class="cite"><a href="#fn3">3</a></sup> Those sit in a second project whose draft timeline points to a comment posting in March 2027 and board adoption in June 2027.<sup class="cite"><a href="#fn6">6</a></sup> Registration of computational load owners is expected to begin in 2027.<sup class="cite"><a href="#fn12">12</a></sup>

**What utilities already require.** In a NERC survey after its alert on large loads, 12% of respondents had requirements that cover the recommended actions, 72% were planning revisions and 15% had no plans.<sup class="cite"><a href="#fn3">3</a></sup>

Texas went first. ERCOT's rule on ride-through for large computational loads was approved by the state regulator on July 9 and took effect on August 1, 2026.<sup class="cite"><a href="#fn11">11</a></sup> It is the only large market where a ride-through floor is already in force. We wrote in [The interruptible reactor](/blog/the-interruptible-reactor) about how Texas also makes big loads switchable on command. Together, those rules make Texas data centres a resource the operator can count on in both directions.

## Why the gap matters more than the rule

Because the load arrives faster than the transition. Dominion reported 54.9 GW of Virginia data centre demand in contracting as of its third-quarter results, up 6.3 GW, or 13%, since December 2025. Of that, 12.2 GW sits under signed electric service agreements, 9.8 GW under construction letters and 32.8 GW in detailed engineering.<sup class="cite"><a href="#fn13">13</a></sup> The signed tranche alone is larger than the roughly 10 GW of computational load PJM counts across its whole system.<sup class="cite"><a href="#fn3">3</a></sup>

<figure class="fig">
<p class="fig-title">Dominion&#39;s signed data centre contracts alone exceed all the computational load PJM counts today</p>
<p class="fig-sub">Gigawatts: PJM&#39;s estimate of computational load on its whole system, against Dominion Energy&#39;s Virginia data centre pipeline by contract stage, as of the third quarter of 2026</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Dominion&#39;s signed data centre contracts alone exceed all the computational load PJM counts today. Gigawatts: PJM&#39;s estimate of computational load on its whole system, against Dominion Energy&#39;s Virginia data centre pipeline by contract stage, as of the third quarter of 2026" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">PJM computational load today</text><rect x="250" y="11.879999999999999" width="95.73170731707319" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="355.7317073170732" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">about 10 GW</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Dominion: signed service agreements</text><rect x="250" y="65.88" width="116.79268292682927" height="30.240000000000002" fill="currentColor"/><text x="376.7926829268293" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">12.2 GW</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Dominion: construction letters</text><rect x="250" y="119.88" width="93.81707317073172" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="353.8170731707317" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">9.8 GW</text><text x="236" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Dominion: detailed engineering</text><rect x="250" y="173.88" width="314" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">32.8 GW</text></svg>
<p class="fig-note">PJM&#39;s figure covers its whole system; Dominion&#39;s covers its Virginia service area only. Dominion&#39;s stages sum to 54.8 GW against its 54.9 GW total because of rounding.</p>
<figcaption>Source: POWER magazine, December 2, 2026 (PJM filing ER27-522); Baxtel, November 3, 2026 (Dominion third-quarter 2026 results)</figcaption>
</figure>

Two things follow. First, much of the load that comes online in 2027 will be inside the transition window. It will connect, operate and only then have to prove compliance. Second, settings that were safe for one site become unsafe in aggregate. NERC's own data show what is at stake: a 50 MW registration threshold would capture about 68.29 GW, or 86%, of existing and forecast computational load by the end of 2027.<sup class="cite"><a href="#fn3">3</a></sup> On those figures the regulated fleet will be several times the 10 GW that produced a 3,800 MW event.

Who is forced to act? **PJM and Dominion** first, because until compliance arrives they have to plan for losing data centres in blocks: holding generators able to back down, watching voltage across Northern Virginia and, if need be, limiting how much new load connects in one place. **Data centre owners** next. Changing protection settings and uninterruptible power supply logic costs far less than the equipment, but every owner will want to keep the margin that protects the servers. **Ratepayers** last, because the cost of any extra operating margin lands in grid charges. That question sits in PJM's separate cost allocation filings, with comments due on January 15, 2027.<sup class="cite"><a href="#fn7">7</a></sup> We covered how PJM's shortfall already falls on data centre zones in [The capacity gap](/blog/the-capacity-gap).

## What would change our view

- **FERC shortens the transition.** If FERC approves ER27-522 with an earlier compliance date for existing sites, the gap narrows to months.
- **Owners move first.** If the largest Virginia operators retune their sites voluntarily before 2028, and a fourth fault passes without a large transfer, the risk is smaller than we think.
- **NERC accelerates.** A ride-through minimum adopted well before June 2027 would put a floor under the whole fleet at once.
- **The pipeline slips.** If Dominion's signed tranche connects more slowly than its contracts imply, the load inside the transition window shrinks.

## What to watch

- **December 31, 2026:** FERC's deadline for NERC's first computational load standards and registration criteria.<sup class="cite"><a href="#fn3">3</a></sup>
- **January 15, 2027:** comments due on PJM's cost allocation and co-location filings (ER27-520 and ER27-531).<sup class="cite"><a href="#fn7">7</a></sup>
- **January 16, 2027:** PJM's requested effective date for its ride-through tariff.<sup class="cite"><a href="#fn3">3</a></sup>
- **March 2027:** NERC's planned comment posting on minimum ride-through requirements, with board adoption targeted for June 2027.<sup class="cite"><a href="#fn6">6</a></sup>
- **Summer 2027:** the first full peak season with more contracted Virginia load and no fleet-wide floor yet in force.

<div class="takeaways">
<h3>The five things to remember</h3>
<ol>
<li><strong>The events are growing.</strong> Three Virginia faults since 2024 moved about 1,500 MW, about 1,500 MW and about 3,800 MW of data centre load onto backup power.</li>
<li><strong>The grid was built for the opposite.</strong> Reserves cover lost generation; July 22's lost load was about 27% more than PJM's 3,000 MW 30-minute reserve.</li>
<li><strong>Rules are coming late.</strong> NERC's first standards set no ride-through minimum; that is targeted for June 2027, and PJM gives existing sites until January 2028.</li>
<li><strong>The load comes first.</strong> Dominion's 12.2 GW of signed agreements exceed the roughly 10 GW of computational load PJM counts today.</li>
<li><strong>Texas is ahead.</strong> ERCOT's ride-through rule took effect on August 1, 2026, the only one in force in a major US market.</li>
</ol>
</div>

## References

<ol class="refs">
<li id="fn1"><span class="src">PJM Inside Lines</span>: PJM, Dominion Review Large Load Transfer Event, August 11, 2026. <a href="https://insidelines.pjm.com/pjm-dominion-review-large-load-transfer-event/" target="_blank" rel="noopener">insidelines.pjm.com</a></li>
<li id="fn2"><span class="src">Utility Dive</span>: PJM eyes data center, crypto reliability requirements after 3.8 GW of load trips offline, August 12, 2026. <a href="https://www.utilitydive.com/news/pjm-nerc-data-center-crypto-reliability-standards/827653/" target="_blank" rel="noopener">utilitydive.com</a></li>
<li id="fn3"><span class="src">POWER magazine</span>: NERC, PJM Advance Computational Load Reliability Requirements as Large-Load Transfers Raise Stability Concerns, December 2, 2026. <a href="https://www.powermag.com/nerc-pjm-advance-computational-load-reliability-requirements-as-large-load-transfers-raise-stability-concerns/" target="_blank" rel="noopener">powermag.com</a></li>
<li id="fn4"><span class="src">PJM Inside Lines</span>: Reliability Standards to Manage Large Load Disconnection Events Proposed by PJM, September 10, 2026. <a href="https://insidelines.pjm.com/reliability-standards-to-manage-large-load-disconnection-events-proposed-by-pjm/" target="_blank" rel="noopener">insidelines.pjm.com</a></li>
<li id="fn5"><span class="src">TechTarget</span>: PJM proposes ride-through rules for large data center loads, September 15, 2026. <a href="https://www.techtarget.com/news/PJM-proposes-ride-through-rules-for-large-data-center-loads/856959/" target="_blank" rel="noopener">techtarget.com</a></li>
<li id="fn6"><span class="src">Premier Energy Management</span>: When the Grid Stumbles, What Should a Data Center Do? NERC Opens Three Days of Ride-Through Rulemaking, December 2026. <a href="https://www.premierenergymanagement.com/post/when-the-grid-stumbles-what-should-a-data-center-do-nerc-opens-three-days-of-ride-through-rulemaki" target="_blank" rel="noopener">premierenergymanagement.com</a></li>
<li id="fn7"><span class="src">Foley &amp; Lardner</span>: FERC Large-Load Tariffs: Compliance Filing Comment Deadlines Imminent, December 2, 2026. <a href="https://www.foley.com/insights/publications/2026/12/ferc-large-load-tariffs-compliance-filing-comment-deadlines-imminent/" target="_blank" rel="noopener">foley.com</a></li>
<li id="fn8"><span class="src">Monitoring Analytics (PJM market monitor)</span>: Supply Uncertainty, Reserve Certainty Senior Task Force, January 28, 2026. <a href="https://www.pjm.com/-/media/DotCom/committees-groups/task-forces/rcstf/2026/20260128/20260128-item-03---imm-supply-uncertainty.pdf" target="_blank" rel="noopener">pjm.com</a></li>
<li id="fn9"><span class="src">Monitoring Analytics (PJM market monitor)</span>: Reserve Requirements IMM Proposal, Reserve Certainty Senior Task Force, May 1, 2026. <a href="https://www.pjm.com/-/media/DotCom/committees-groups/task-forces/rcstf/2026/20260501/20260501-item-03a---imm-reserve-requirement-proposal.pdf" target="_blank" rel="noopener">pjm.com</a></li>
<li id="fn10"><span class="src">PJM</span>: July 2026 Operations Summary, System Operations Subcommittee, July 30, 2026. <a href="https://www.pjm.com/-/media/DotCom/committees-groups/subcommittees/sos/2026/20260730/20260730-item-02---july-2026-operations-summary.pdf" target="_blank" rel="noopener">pjm.com</a></li>
<li id="fn11"><span class="src">ERCOT</span>: NOGRR 282, Board Priority: Large Computational Load Ride-Through Requirements, approved July 9, 2026, effective August 1, 2026. <a href="https://www.ercot.com/mktrules/issues/NOGRR282" target="_blank" rel="noopener">ercot.com</a></li>
<li id="fn12"><span class="src">ERCOT</span>: NERC Computational Load Update, Large Load Working Group, November 19, 2026. <a href="https://www.ercot.com/files/docs/2026/11/18/2.-NERC-Computational-Load-Update-for-ERCOT-LLWG-November.pdf" target="_blank" rel="noopener">ercot.com</a></li>
<li id="fn13"><span class="src">Baxtel</span>: Dominion Energy reports 54.9GW data center pipeline, up 13% since December, November 3, 2026 (citing Dominion's third-quarter 2026 results). <a href="https://baxtel.com/news/dominion-energy-reports-54-9gw-data-center-pipeline-up-13-since-december" target="_blank" rel="noopener">baxtel.com</a></li>
</ol>

<p class="disclaimer"><strong>Disclaimer.</strong> This note is research and commentary, not investment advice. Sources differ on event sizes: PJM puts the February 2025 event at about 1,500 MW and POWER magazine at 1.8 GW; PJM's two July 22 waves (2,970 MW and 1,099 MW) add to more than its net figure of about 3,800 MW, which matches the fall in PJM load. The 3,000 MW reserve figure is the market monitor's description of PJM's 30-minute requirement. The 27% comparison and the ratio of Dominion's signed tranche to PJM's computational load are Polygon Digital's arithmetic. PJM's computational load figure covers its whole system; Dominion's pipeline covers its Virginia service area. NERC's June 2027 adoption date is a draft timeline.</p>
