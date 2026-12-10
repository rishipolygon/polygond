---
title: "The full cost: the new federal law doubles what data centres pay for grid power, but the real lever is who gets firm megawatts"
date: 2026-12-10
photo: File:Anchor pylon of high-voltage overhead power line 750 kV.jpg
photo_alt: An anchor pylon carrying a high-voltage overhead power line
photo_focus: 50% 50%
summary: On December 3 the Bipartisan American Affordability and Jobs Act became law, and its data centre section makes computing loads pay the full cost of the grid built for them. Rhodium Group estimates full use of those rules lifts the grid power price a data centre pays by 88% to 102%, yet raises the total cost of a 1 GW campus by only 10% to 11%. We think the price change will not slow the build much. The change that matters is that states can now ration firm grid capacity, which pushes the fastest projects toward interruptible service and their own gas.
tags: capital, power, ai-infra
pillar: capital
---

<p class="article-dek">On December 3 the President signed the Bipartisan American Affordability and Jobs Act (BAAJA), after a 249 to 176 House vote on December 1 and a 62 to 33 Senate vote on November 19.<sup class="cite"><a href="#fn1">1</a></sup> Section 2107 tells the Federal Energy Regulatory Commission (FERC) to make data centres pay both their share of the existing transmission grid and the cost of what is built for them, and gives states new tools to set the terms of service.<sup class="cite"><a href="#fn2">2</a></sup> The headlines call it the end of cheap grid power for AI. The numbers say something narrower.</p>

<p class="lead">Our thesis in one sentence: BAAJA will roughly double the grid price data centres pay but add only about a tenth to what a campus costs to run, so it will not stop the build; what changes the map is that states can now ration firm megawatts through open seasons, which makes interruptible grid service plus on-site gas the fastest route to power.</p>

<div class="stat-band">
<div class="stat"><span class="stat-v">38%</span><span class="stat-l">Share of the 2025 grid costs linked to their growth that data centres paid<sup class="cite"><a href="#fn4">4</a></sup></span></div>
<div class="stat"><span class="stat-v">88% to 102%</span><span class="stat-l">Rise in the grid power price data centres pay under full use of the rules<sup class="cite"><a href="#fn3">3</a></sup></span></div>
<div class="stat"><span class="stat-v">10% to 11%</span><span class="stat-l">Rise in total annual cost for a 1 GW data centre<sup class="cite"><a href="#fn3">3</a></sup></span></div>
<div class="stat"><span class="stat-v">March 3, 2027</span><span class="stat-l">Deadline for FERC's new pricing policy and proposed rule<sup class="cite"><a href="#fn2">2</a></sup></span></div>
</div>

## What problem is the law trying to fix?

Who pays for the wires. A Cornell University study published in Nature Energy on November 9 looked at 4,000 existing and proposed data centres across four US grids and found that, on average, data centres paid only 38% of the grid infrastructure costs linked to their growth. In 2025 that was $3.12 billion of an $8.25 billion bill. The other $5.13 billion fell largely on households.<sup class="cite"><a href="#fn4">4</a></sup>

The mechanism is old rate design meeting a new kind of load. Transmission costs are usually spread by past consumption, so a customer that arrives fast and big gets charged on the old pattern while everyone else carries the new lines. Cornell found transmission investment rose from $2 billion in 2020 to $34 billion in 2025, with data centres driving much of the rise, and that the cost sharing crosses state lines: households in New Jersey, Pennsylvania and Ohio help pay for upgrades tied to data centres in Virginia. In the hubs hit hardest, data centre growth had lifted wholesale power prices by nearly 10% or more by 2025, and by 15% in Virginia.<sup class="cite"><a href="#fn4">4</a></sup>

<figure class="fig">
<p class="fig-title">Other customers paid 62% of the grid costs data centres created in 2025</p>
<p class="fig-sub">Billions of US dollars of 2025 grid infrastructure costs linked to data centre growth, four US grids</p>
<svg viewBox="0 0 700 120" role="img" aria-label="Other customers paid 62% of the grid costs data centres created in 2025. Billions of US dollars of 2025 grid infrastructure costs linked to data centre growth, four US grids" xmlns="http://www.w3.org/2000/svg"><text x="196" y="34.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Paid by data centres</text><rect x="210" y="13.2" width="215.29824561403512" height="33.6" fill="currentColor" fill-opacity="0.32"/><text x="435.2982456140351" y="34.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$3.12B</text><text x="196" y="94.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Paid by other customers</text><rect x="210" y="73.2" width="354" height="33.6" fill="currentColor"/><text x="574" y="94.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$5.13B</text></svg>
<p class="fig-note">Total of $8.25 billion. Data centres paid 38%, or $3.12 billion.</p>
<figcaption>Source: Cornell University, Nature Energy study, November 9, 2026</figcaption>
</figure>

<figure class="fig">
<p class="fig-title">Transmission spending rose about 17-fold in five years</p>
<p class="fig-sub">Transmission investment tracked in the Cornell study, billions of US dollars</p>
<svg viewBox="0 0 700 120" role="img" aria-label="Transmission spending rose about 17-fold in five years. Transmission investment tracked in the Cornell study, billions of US dollars" xmlns="http://www.w3.org/2000/svg"><text x="196" y="34.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">2020</text><rect x="210" y="13.2" width="20.823529411764707" height="33.6" fill="currentColor" fill-opacity="0.32"/><text x="240.8235294117647" y="34.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$2B</text><text x="196" y="94.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">2025</text><rect x="210" y="73.2" width="354" height="33.6" fill="currentColor"/><text x="574" y="94.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$34B</text></svg>
<p class="fig-note">The study attributes much of the rise to data centre growth.</p>
<figcaption>Source: Cornell University, Nature Energy study, November 9, 2026</figcaption>
</figure>

That is the political fuel. A separate Ratepayer Protection Act passed the House 417 to 3 in September, and in March Amazon, Google, Meta, Microsoft, OpenAI, Oracle and xAI signed a voluntary pledge to cover their own power costs.<sup class="cite"><a href="#fn8">8</a></sup> BAAJA turns the pledge into federal law.

## What does Section 2107 actually require?

Three things, in order of how much money they move.

**"And" pricing on transmission.** The law tells FERC to rewrite its 1994 transmission pricing policy statement. It sets the policy that data centre owners and operators bear the full cost of service and infrastructure built to serve them, whether or not they end up taking that service, and requires rates of embedded cost plus "a reasonable assessment" of incremental cost.<sup class="cite"><a href="#fn1">1</a></sup> The Bipartisan Policy Center calls this an "and pricing" model.<sup class="cite"><a href="#fn6">6</a></sup> FERC must revise its policy statement and propose a rule within 90 days, which the National Law Review puts at March 3, 2027, with a final rule due one year after the proposal.<sup class="cite"><a href="#fn2">2</a></sup> The bill as introduced gave FERC 270 days for each step.<sup class="cite"><a href="#fn1">1</a></sup>

**Retail floors in a new Federal Power Act Section 229.** No retail incremental cost may be shifted to other customers; a utility must recover its costs even if a data centre stops buying; and it must take financial assurance before building generation, transmission or distribution for one.<sup class="cite"><a href="#fn2">2</a></sup> Earlier drafts applied only above 20 MW. The final text dropped the threshold and covers any "computational load site", defined by what it does, not how big it is.<sup class="cite"><a href="#fn1">1</a></sup> The floors apply to facilities that connect on or after enactment, and state arrangements approved before it stay in force.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn2">2</a></sup>

**State tools.** A state may put data centres in their own rate class, charge them above cost and credit the surplus to other customers, require them to bring their own generation, and award grid access through competitive open seasons.<sup class="cite"><a href="#fn6">6</a></sup> Each open season award must state a maximum firm demand in megawatts.<sup class="cite"><a href="#fn2">2</a></sup> Terms can include buying or building generation, or flexibility agreements that cap how much a site draws and when.<sup class="cite"><a href="#fn7">7</a></sup> FERC must also offer a lower transmission rate to data centres that choose non-firm service.<sup class="cite"><a href="#fn2">2</a></sup>

## How much more will data centres pay?

On transmission alone, Grid Strategies estimated in November that the pricing change would mean about $55 billion of payments from data centres over a decade, $35 billion more than under existing policy. That estimate was made on the earlier text.<sup class="cite"><a href="#fn5">5</a></sup> Spread evenly, $55 billion is about $5.5 billion a year, in line with the early estimates of around $6 billion a year that the Bipartisan Policy Center collected.<sup class="cite"><a href="#fn6">6</a></sup>

The more useful number is per campus. Rhodium Group modelled the bill as introduced and found that charging data centres the incremental cost they cause would raise the retail price of their grid-connected power by 88% to 102%. Run through Epoch AI's cost model, that becomes a 10% to 11% increase in the total annualized capital and operating cost of a 1 GW data centre.<sup class="cite"><a href="#fn3">3</a></sup>

<figure class="fig">
<p class="fig-title">Doubling the grid price adds only about a tenth to a 1 GW campus&#39;s costs</p>
<p class="fig-sub">Estimated increase from full use of the law&#39;s data centre cost rules, percent</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Doubling the grid price adds only about a tenth to a 1 GW campus&#39;s costs. Estimated increase from full use of the law&#39;s data centre cost rules, percent" xmlns="http://www.w3.org/2000/svg"><text x="196" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Grid power price, low</text><rect x="210" y="11.879999999999999" width="305.4117647058824" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="525.4117647058824" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">88%</text><text x="196" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Grid power price, high</text><rect x="210" y="65.88" width="354" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">102%</text><text x="196" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Total cost, low</text><rect x="210" y="119.88" width="34.705882352941174" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="254.70588235294116" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">10%</text><text x="196" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Total cost, high</text><rect x="210" y="173.88" width="38.1764705882353" height="30.240000000000002" fill="currentColor"/><text x="258.1764705882353" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">11%</text></svg>
<p class="fig-note">Rhodium modelled the bill as introduced on September 30, 2026. Total cost is annualized capital and operating cost for a 1 GW data centre, using Epoch AI&#39;s cost model.</p>
<figcaption>Source: Rhodium Group, November 2, 2026</figcaption>
</figure>

The gap between those two numbers is the whole story. By our arithmetic on Rhodium's ranges, if doubling the grid price lifts total cost by about a tenth, grid power is only about a tenth of what it costs to own and run an AI campus. The other nine tenths is everything else, starting with the chips. A 10% cost increase is real money at gigawatt scale, but it is not the difference between building and not building for a company that has already committed to the chips. Rhodium itself says whether on-grid advantages justify a 10% cost increase is beyond the scope of its analysis.<sup class="cite"><a href="#fn3">3</a></sup>

On the other side of the ledger, Rhodium estimates the law's power provisions cut household electricity bills by $50 to $78 a year by 2040 against a world without BAAJA.<sup class="cite"><a href="#fn3">3</a></sup>

## So why do we think the map changes anyway?

Because price was never the binding constraint. Time to power is. One analyst at Dell'Oro Group put it plainly: "the real limit on the build-out is still power availability and interconnection queues."<sup class="cite"><a href="#fn9">9</a></sup> BAAJA does not shorten those queues for data centres. What it does is hand states a formal way to ration firm capacity, through open seasons that state a maximum firm megawatt figure per award and favour projects that bring the most benefit to ratepayers and local communities.<sup class="cite"><a href="#fn7">7</a></sup><sup class="cite"><a href="#fn2">2</a></sup>

Put the pieces together from the developer's side. Firm grid service now costs roughly double and may be capped by an open season. Non-firm service comes at a lower federal rate by law. On-site generation sits outside the utility's rate base entirely. The rational package for a developer racing to energize is a smaller firm award, a larger non-firm tranche, and its own gas turbines or engines to cover the hours the grid can cut it off. We described one version of that trade in West Texas in <a href="/blog/the-gas-landlords">The gas landlords</a>, and the queue arithmetic behind it in <a href="/blog/the-paper-gigawatts">The paper gigawatts</a>.

Rhodium's modelling points the same way and shows the cost of it. More than half of the announced gas capacity in the data it used is simple-cycle turbines or reciprocating engines, the least efficient kinds, and the lateral pipelines that feed off-grid sites usually stay inside one state and need no federal permit. Meeting data centre demand from the grid produces 31% to 90% lower greenhouse gas emissions than off-grid gas.<sup class="cite"><a href="#fn3">3</a></sup> A law written to protect household bills can, at the margin, push the fastest projects off the cleaner, cheaper system. Rhodium's core case still has data centres reaching 17% of US electricity demand in 2040, so this is a question of where that load sits, not whether it arrives.<sup class="cite"><a href="#fn3">3</a></sup>

## Who is forced to act?

**FERC**, first and on a clock: a policy statement and proposed rule by March 3, 2027. The word "reasonable" in "a reasonable assessment of incremental cost" is where the 88% to 102% range gets set, and it will be litigated.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn2">2</a></sup> The law also sets a 150-day window to seek judicial review of certain federal authorizations.<sup class="cite"><a href="#fn9">9</a></sup>

**State commissions**, which now decide whether to use open seasons, separate rate classes and bring-your-own-generation rules. States with large data centre pipelines and angry voters will move first; the floors in Section 229 apply everywhere regardless.<sup class="cite"><a href="#fn2">2</a></sup><sup class="cite"><a href="#fn7">7</a></sup>

**Utilities**, which must collect financial assurance before building for a data centre and recover their costs even if it walks away.<sup class="cite"><a href="#fn2">2</a></sup> That moves stranded-asset risk from the rate base to the developer's balance sheet, which favours hyperscalers with investment-grade credit over smaller developers that need project finance.

**Developers**, who now have to price three things at once: firm grid capacity, non-firm grid capacity and self-supply. Small on-site resources get a separate path too: Section 2108 sets rules for aggregated behind-the-meter resources, each of 5 kW to 5 MW and able to deliver within 15 minutes of a call.<sup class="cite"><a href="#fn1">1</a></sup>

## What would change our view

- **FERC sets incremental cost far above Rhodium's range.** If the March proposal pushes total campus cost up by much more than 10% to 11%, price, not time, becomes the constraint and some projects move abroad or stop.
- **States leave the open season tool unused.** If commissions keep first-come queues, the rationing effect we expect never shows up, and the law is mostly a transfer from data centres to households.
- **On-site gas gets slower than the grid.** If turbine lead times and lateral pipeline costs stretch, the self-supply route loses its speed edge. We covered the turbine backlog in <a href="/blog/the-turbine-queue">The turbine queue</a>.
- **Rhodium's numbers move on the final text.** Its modelling used the September 30 bill; the enacted law dropped the 20 MW threshold and shortened FERC's deadlines.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn3">3</a></sup>

## What to watch

- **March 3, 2027:** FERC's revised transmission pricing policy and proposed rule, including the non-firm discount.<sup class="cite"><a href="#fn2">2</a></sup>
- **About June 1, 2027:** 180 days after enactment, the Energy Department's Data Center Community Assistance Program and toolkit are due.<sup class="cite"><a href="#fn2">2</a></sup>
- **First state open season:** the first commission to award firm megawatts competitively will show how big a firm award a data centre can expect.
- **About March 2028:** FERC's final rule, due one year after the proposal.<sup class="cite"><a href="#fn2">2</a></sup>
- **About June 2028:** Section 2108's ban on prohibited market practices against aggregated behind-the-meter resources takes effect, 18 months after enactment.<sup class="cite"><a href="#fn1">1</a></sup>

<div class="takeaways">
<h3>The five things to remember</h3>
<ol>
<li><strong>The problem.</strong> Data centres paid 38% of the 2025 grid costs linked to their growth; other customers paid $5.13 billion.</li>
<li><strong>The rule.</strong> FERC must make data centres pay embedded plus incremental transmission cost, with a proposal due March 3, 2027.</li>
<li><strong>The price.</strong> Rhodium estimates grid power gets 88% to 102% dearer for data centres, but a 1 GW campus costs only 10% to 11% more.</li>
<li><strong>The lever.</strong> States can now ration firm megawatts through open seasons, and non-firm service gets a lower rate by law.</li>
<li><strong>The likely result.</strong> Smaller firm awards, more interruptible service and more on-site gas, not fewer data centres.</li>
</ol>
</div>

## References

<ol class="refs">
<li id="fn1"><span class="src">Foley Hoag</span>: BAAJA Blast Off: what changed on the way to the President's desk, December 3, 2026. <a href="https://foleyhoag.com/news-and-insights/blogs/energy-and-climate-counsel/2026/december/baaja-blast-off-what-changed-on-the-way-to-the-president-s-desk/" target="_blank" rel="noopener">foleyhoag.com</a></li>
<li id="fn2"><span class="src">National Law Review (Babst Calland)</span>: Bipartisan American Affordability and Jobs Act of 2026: key data center, power and grid implications, December 8, 2026. <a href="https://natlawreview.com/article/bipartisan-american-affordability-and-jobs-act-2026-key-data-center-power-and-grid" target="_blank" rel="noopener">natlawreview.com</a></li>
<li id="fn3"><span class="src">Rhodium Group</span>: Estimating the US energy system impacts of the Bipartisan American Affordability and Jobs Act, November 2, 2026. <a href="https://rhg.com/research/baaja-us-energy-system-impacts/" target="_blank" rel="noopener">rhg.com</a></li>
<li id="fn4"><span class="src">Cornell Chronicle</span>: Data centers need power, lower income, rural residents pay the price, on a study in Nature Energy, November 9, 2026. <a href="https://news.cornell.edu/index.php/stories/2026/11/data-centers-need-power-lower-income-rural-residents-pay-price" target="_blank" rel="noopener">news.cornell.edu</a></li>
<li id="fn5"><span class="src">Data Center Frontier</span>: 5 things you didn't know about BAAJA and data centers, November 25, 2026, updated December 4, 2026 (citing Grid Strategies). <a href="https://www.datacenterfrontier.com/energy/article/55421530/5-things-you-didnt-know-about-baaja-and-data-centers" target="_blank" rel="noopener">datacenterfrontier.com</a></li>
<li id="fn6"><span class="src">Bipartisan Policy Center</span>: Explaining the affordability in the Bipartisan American Affordability and Jobs Act, updated December 7, 2026. <a href="https://bipartisanpolicy.org/explainer/explaining-the-affordability-in-the-bipartisan-american-affordability-and-jobs-act/" target="_blank" rel="noopener">bipartisanpolicy.org</a></li>
<li id="fn7"><span class="src">Latitude Media</span>: Post-BAAJA, states have sway over data center power, December 9, 2026. <a href="https://www.latitudemedia.com/news/post-baaja-states-have-sway-over-data-center-power/" target="_blank" rel="noopener">latitudemedia.com</a></li>
<li id="fn8"><span class="src">Techlicious via Yahoo News</span>: Trump signs law making AI data centers pay their own power costs, December 4, 2026. <a href="https://www.yahoo.com/news/politics/articles/trump-signs-law-making-ai-202821474.html" target="_blank" rel="noopener">yahoo.com</a></li>
<li id="fn9"><span class="src">Network World</span>: How the new Jobs Act will impact future data center development, December 9, 2026. <a href="https://www.networkworld.com/article/4258753/how-the-new-jobs-act-will-impact-future-data-center-development.html" target="_blank" rel="noopener">networkworld.com</a></li>
</ol>

<p class="disclaimer"><strong>Disclaimer.</strong> This note is research and commentary, not investment advice. Rhodium Group's price and cost estimates model the bill as introduced on September 30, 2026, not the enacted text, and assume states use the optional tools fully. The Grid Strategies $55 billion and $35 billion figures are as reported by Data Center Frontier and also predate Senate passage. The annual average of the Grid Strategies figure and the share of campus cost that is grid power are Polygon Digital's own arithmetic on published figures. The March 3, 2027 deadline is the National Law Review's reading of the 90-day clock; the June 2027 and 2028 dates are our counts from the December 3, 2026 signing. Views are as of the publication date.</p>
