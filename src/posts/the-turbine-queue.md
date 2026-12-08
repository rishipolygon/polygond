---
title: "The turbine queue: AI's power problem is a factory problem"
date: 2026-12-04
photo: File:A view from a natural gas combined cycle power plant.jpg
photo_alt: A natural gas combined-cycle power plant
photo_focus: 50% 50%
summary: Developers have announced more than 115 gigawatts of on-site gas power for US data centers, and less than 5 gigawatts of it is running. The gas is there. The machines that burn it most efficiently are sold out for years, so the build is being re-routed to engines, small turbines and fuel cells that cost about twice as much per megawatt-hour as grid power. This note measures the queue, what is being built in its place, and what the detour costs.
tags: ai-infra, power, gas
pillar: ai-infra
---

<p class="article-dek">Six months ago we wrote that the scarce input for AI was a firm gigawatt, not a chip. That is still true, but the shortage has moved one step up the supply chain. There is enough gas. There are not enough large turbines to burn it, and the order books at the companies that make them now stretch most of the way to the next decade.</p>

<p class="lead">Our thesis in one sentence: the turbine shortage will not slow the AI build, it will re-route it to engines, small turbines and fuel cells that can ship sooner, and the price of that detour, power that costs roughly twice what the grid charges and burns more gas per megawatt-hour, is what speed actually costs in 2026.</p>

<div class="stat-band">
<div class="stat"><span class="stat-v">122 GW</span><span class="stat-l">GE Vernova gas turbine backlog plus slot reservations at September 30, up from 116 GW a quarter earlier<sup class="cite"><a href="#fn1">1</a></sup></span></div>
<div class="stat"><span class="stat-v">~6 years</span><span class="stat-l">Time to ship that book at the third quarter pace of 5 GW, our arithmetic<sup class="cite"><a href="#fn1">1</a></sup></span></div>
<div class="stat"><span class="stat-v">4.9 GW</span><span class="stat-l">On-site gas for US data centers that is operating, out of more than 115 GW planned<sup class="cite"><a href="#fn3">3</a></sup></span></div>
<div class="stat"><span class="stat-v">~2x</span><span class="stat-l">Estimated cost of on-site power from engines, small turbines or fuel cells against Texas grid power<sup class="cite"><a href="#fn8">8</a></sup></span></div>
</div>

## What happened, in order

**April 16.** Wärtsilä, the Finnish engine maker, took a 412 MW order for a hyperscale data center in Ohio: 40 gas engines, with operation expected in early 2028. It was the company's fourth US data center order and took its total sold into that market past 1.6 GW.<sup class="cite"><a href="#fn9">9</a></sup>

**April 27.** BloombergNEF reported that the cost of building a new combined cycle gas plant in the US had risen from less than $1,500 per kilowatt in 2023 to $2,157 in 2025, and that plants now take 23% longer to finish. Turbines are up to 30% of the cost of a plant.<sup class="cite"><a href="#fn5">5</a></sup>

**July 28.** Bloom Energy, which makes fuel cells that run on natural gas, reported second quarter revenue of $1.07 billion, up 166% from a year earlier, and raised its 2026 revenue guidance to between $3.9 billion and $4.2 billion.<sup class="cite"><a href="#fn11">11</a></sup>

**August 4.** Caterpillar reported power generation sales of $3.1 billion for the second quarter, up 29%, and said the growth in large engines and turbines came "primarily in data center applications."<sup class="cite"><a href="#fn10">10</a></sup>

**August 10.** Siemens Energy said its gas turbine backlog had reached 69 GW after booking 15 GW in a single quarter. Its chief financial officer said lead times "now run three years or more." The company expects to deliver 15 to 16 GW this year.<sup class="cite"><a href="#fn2">2</a></sup>

**October 28.** GE Vernova reported 64 GW of gas equipment in backlog and another 58 GW of paid slot reservations, 122 GW in total, and said it expects to end the year with at least 130 GW under contract. It shipped 5 GW in the quarter.<sup class="cite"><a href="#fn1">1</a></sup>

**November 13.** SpaceX applied to Texas regulators for an air permit covering about 4.3 GW of Bloom fuel cells at its Starbase site, according to Bloomberg's reporting of the filing. The application sets no contract value or delivery schedule. A separate permit for a 750 MW gas plant at the same site was issued in November.<sup class="cite"><a href="#fn12">12</a></sup>

**November 24.** MIT Technology Review, using data from the tracker Cleanview, counted more than 100 planned on-site gas plants for data centers with a combined capacity above 115 GW. Operating: 4.9 GW. Under construction: 15.8 GW.<sup class="cite"><a href="#fn3">3</a></sup>

<figure class="fig">
<p class="fig-title">Of 115 GW planned, under 5 GW is running</p>
<p class="fig-sub">On-site gas power tied to US data centers, gigawatts, October 2026</p>
<svg viewBox="0 0 700 162" role="img" aria-label="Of 115 GW planned, under 5 GW is running. On-site gas power tied to US data centers, gigawatts, October 2026" xmlns="http://www.w3.org/2000/svg"><text x="196" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Planned</text><rect x="210" y="11.879999999999999" width="354" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">115+ GW</text><text x="196" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Under construction</text><rect x="210" y="65.88" width="48.63652173913044" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="268.63652173913044" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">15.8 GW</text><text x="196" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Operating</text><rect x="210" y="119.88" width="15.083478260869565" height="30.240000000000002" fill="#FF5B1F"/><text x="235.08347826086955" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="#FF5B1F">4.9 GW</text></svg>
<p class="fig-note">Planned includes announcements with no permit or equipment order.</p>
<figcaption>Source: Cleanview data as reported by MIT Technology Review, November 24, 2026</figcaption>
</figure>

## How long is the queue?

The simplest way to measure a queue is to divide what has been promised by how fast it is being delivered.

GE Vernova has 122 GW of gas equipment under contract or reserved, and shipped 5 GW in the third quarter.<sup class="cite"><a href="#fn1">1</a></sup> At that pace, about 20 GW a year, the existing book takes roughly six years to clear. Siemens Energy has 69 GW in backlog and expects to deliver 15 to 16 GW this year, which is more than four years of work.<sup class="cite"><a href="#fn2">2</a></sup> Both companies are adding factory capacity, so the real wait is shorter than that arithmetic suggests. But both order books are also still growing faster than shipments. GE Vernova signed 11 GW of new contracts in the quarter in which it shipped 5 GW.<sup class="cite"><a href="#fn1">1</a></sup>

The detail that matters is the slot reservation. A customer pays to hold a place in the production line before it has a firm project. GE Vernova has 58 GW of these.<sup class="cite"><a href="#fn1">1</a></sup> That is a market in which buyers are paying for the right to wait.

It also explains the gap in the chart above. Only about 4% of planned on-site gas capacity is running, and less than a fifth is either running or under construction.<sup class="cite"><a href="#fn3">3</a></sup> Cleanview's own breakdown is that roughly 60% of the pipeline exists only as announcements or early plans.<sup class="cite"><a href="#fn6">6</a></sup> A press release costs nothing. A turbine slot does.

## What gets built instead?

A developer who cannot get a large, efficient turbine before 2029 has three alternatives, and all three are selling well.

**Engines.** These are very large versions of the piston engine, sold in blocks of roughly 10 MW each and lined up by the dozen. Lead times run 15 to 24 months.<sup class="cite"><a href="#fn7">7</a></sup> Caterpillar holds the largest share of permitted on-site capacity in Cleanview's data, about a third, with more than 8.8 GW of engines and small turbines permitted.<sup class="cite"><a href="#fn6">6</a></sup>

**Small turbines.** Aeroderivative units are jet engines adapted to generate power, typically 35 to 50 MW each. They are quicker to obtain than the large machines, at 18 to 36 months, though that wait is lengthening too.<sup class="cite"><a href="#fn7">7</a></sup>

**Fuel cells.** These convert gas to electricity chemically, with no combustion, and can be installed within weeks of delivery.<sup class="cite"><a href="#fn7">7</a></sup> Bloom holds about 14% of permitted capacity in Cleanview's data,<sup class="cite"><a href="#fn6">6</a></sup> and the Starbase filing, if it becomes an order, would be among the largest single on-site power projects announced.<sup class="cite"><a href="#fn12">12</a></sup>

<figure class="fig">
<p class="fig-title">Turbines still dominate the plans, but engines are already a fifth</p>
<p class="fig-sub">Announced on-site gas capacity for US data centers by equipment type, gigawatts</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Turbines still dominate the plans, but engines are already a fifth. Announced on-site gas capacity for US data centers by equipment type, gigawatts" xmlns="http://www.w3.org/2000/svg"><text x="196" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Gas turbines</text><rect x="210" y="11.879999999999999" width="354" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">~70 GW</text><text x="196" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Engines</text><rect x="210" y="65.88" width="91.02857142857142" height="30.240000000000002" fill="#FF5B1F"/><text x="311.0285714285714" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="#FF5B1F">~18 GW</text><text x="196" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Not disclosed</text><rect x="210" y="119.88" width="65.74285714285715" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="285.74285714285713" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">13 GW</text><text x="196" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Mixed</text><rect x="210" y="173.88" width="15.17142857142857" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="235.17142857142858" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">3 GW</text></svg>
<p class="fig-note">RBC&#39;s categories sum to about 104 GW against its 101 GW headline. Fuel cells are not broken out.</p>
<figcaption>Source: RBC Capital Markets, May 14, 2026 (Bloomberg, company reports)</figcaption>
</figure>

RBC's count from May shows the mix on paper: about 70 GW of turbines, about 18 GW of engines, and 13 GW where the developer has not said.<sup class="cite"><a href="#fn4">4</a></sup> We expect the share of turbines to fall as plans turn into purchase orders, because the plans were written before the buyers saw the delivery dates. MIT Technology Review reports that very few of the planned plants will use combined cycle turbines, the most efficient kind, and that manufacturers' delays are pushing developers "toward less-efficient alternatives."<sup class="cite"><a href="#fn3">3</a></sup>

## What does the detour cost?

It costs money and it costs gas.

On money, the best public estimate we have found puts on-site power from engines at $88 to $122 per megawatt-hour, from small turbines at $103 to $126, and from fuel cells at $94 to $152. Grid power at transmission voltage in Texas is $45 to $60.<sup class="cite"><a href="#fn8">8</a></sup> These are estimates that depend heavily on the gas price and on how fast the equipment is paid off, but the conclusion holds across the ranges: power you build yourself in a hurry costs about twice as much as power you wait for.

<figure class="fig">
<p class="fig-title">Every on-site option costs about twice what the grid does</p>
<p class="fig-sub">Estimated levelized cost of power, dollars per megawatt-hour, bar drawn at the midpoint of each range</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Every on-site option costs about twice what the grid does. Estimated levelized cost of power, dollars per megawatt-hour, bar drawn at the midpoint of each range" xmlns="http://www.w3.org/2000/svg"><text x="196" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Grid power, ERCOT</text><rect x="210" y="11.879999999999999" width="151.09756097560975" height="30.240000000000002" fill="#FF5B1F"/><text x="371.0975609756098" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="#FF5B1F">$45 to $60</text><text x="196" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Engines</text><rect x="210" y="65.88" width="302.1951219512195" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="522.1951219512196" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$88 to $122</text><text x="196" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Small turbines</text><rect x="210" y="119.88" width="329.5365853658537" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="549.5365853658536" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$103 to $126</text><text x="196" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Fuel cells</text><rect x="210" y="173.88" width="354" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$94 to $152</text></svg>
<p class="fig-note">Fuel cell range assumes $3,000 to $4,000 per kW installed. Excludes gas laterals, land, taxes and incentives.</p>
<figcaption>Source: GR1D estimates, November 2026 (capital recovered over 10 years at 8%, gas at $3.34 to $4.50 per MMBtu, 85% load factor)</figcaption>
</figure>

The reason developers pay it is that the alternative is not cheap grid power. The alternative is no power for several years. A gigawatt campus that opens two years earlier earns two more years of revenue on tens of billions of dollars of chips, and against that the power bill is a small number. Fuel cells make the point most clearly: at $3,000 to $4,000 per kilowatt they cost about twice what an engine plant does to build,<sup class="cite"><a href="#fn7">7</a></sup><sup class="cite"><a href="#fn8">8</a></sup> and they are still winning orders, because they arrive first.

On gas, the efficiency gap is large. Using the heat rates in the same data, a gigawatt of small turbines running flat out burns about 0.23 billion cubic feet of gas a day. Engines burn 0.19 to 0.22. Bloom's fuel cells, measured from federal plant data, burn about 0.17.<sup class="cite"><a href="#fn8">8</a></sup> The best combined cycle plants, at better than 60% efficiency, would need roughly 0.14.<sup class="cite"><a href="#fn7">7</a></sup> Those are our conversions, and the sources measure efficiency on slightly different bases, so treat the gap as approximate. The direction is not in doubt. Every gigawatt that moves from a large turbine to a small one or an engine needs more gas, on the order of a third to a half more.

This is the part that matters for the gas market, and it sharpens what we argued in <a href="/blog/the-gas-behind-the-boom">The gas behind the boom</a>. RBC forecasts data centers will use about 6.1 billion cubic feet a day by 2030.<sup class="cite"><a href="#fn4">4</a></sup> Forecasts like that depend on what kind of machine does the burning. A fleet built from whatever could be delivered is a thirstier fleet than the one in the original plans.

## Who gets paid?

For three years the answer to "who benefits from AI power demand" has been the three large turbine makers. Their order books say that trade is well understood. GE Vernova's total backlog reached $197 billion in September, and its power orders in the quarter were $21.8 billion.<sup class="cite"><a href="#fn1">1</a></sup>

The less crowded observation is that a sold-out product pushes demand to its substitutes. Caterpillar, Wärtsilä and Bloom are not turbine majors, and each is reporting growth that traces directly to data centers.<sup class="cite"><a href="#fn9">9</a></sup><sup class="cite"><a href="#fn10">10</a></sup><sup class="cite"><a href="#fn11">11</a></sup> Bloom is reported to be doubling its factory capacity to 2 GW a year by the end of 2026.<sup class="cite"><a href="#fn8">8</a></sup> Set against one permit application for 4.3 GW,<sup class="cite"><a href="#fn12">12</a></sup> that shows how quickly the substitute can become supply constrained as well.

The second group is the one that sells the fuel. If on-site plants are less efficient than planned, the same megawatts need more gas and more pipe. That favours producers and pipeline operators near the campuses, which in practice means Texas and the Appalachian basin. Cleanview finds five states hold 83% of proposed on-site capacity.<sup class="cite"><a href="#fn6">6</a></sup> We looked at who controls that land in <a href="/blog/the-gigawatt-land-grab">The gigawatt land grab</a>.

## What would change our view

**The queue shortens.** If turbine makers add capacity faster than they add orders, lead times fall and the case for paying double weakens. The number to check each quarter is contracts signed against gigawatts shipped. At GE Vernova it was 11 against 5 last quarter.<sup class="cite"><a href="#fn1">1</a></sup> When that ratio drops below one, the shortage is ending.

**The plans evaporate.** Sixty percent of the on-site pipeline is announcements.<sup class="cite"><a href="#fn6">6</a></sup> If AI spending slows, those disappear first, and slot reservations, which are easier to walk away from than firm orders, would follow. GE Vernova's reservations fell from 63 to 58 GW last quarter, but only because 13 GW converted to firm orders.<sup class="cite"><a href="#fn1">1</a></sup> A fall without conversion would be the warning.

**The grid catches up.** On-site power is a way around a slow grid connection. Faster connection rules for large loads would pull demand back toward utilities and the efficient plants they build.

**Fuel cell costs prove higher than quoted.** The $3,000 to $4,000 per kilowatt figure comes from industry estimates. The US Energy Information Administration's planning assumption is more than twice that, and at that level fuel cell power costs $210 to $272 per megawatt-hour.<sup class="cite"><a href="#fn8">8</a></sup> If real projects land closer to the government figure, fuel cells go back to being a niche.

## What to watch

**Late January 2027: GE Vernova fourth quarter results.** Whether it exits the year above 130 GW under contract, and whether new contracts still outrun shipments.<sup class="cite"><a href="#fn1">1</a></sup>

**Late January 2027: Caterpillar fourth quarter results.** Power generation sales grew 29% in the second quarter.<sup class="cite"><a href="#fn10">10</a></sup> A further acceleration would confirm that engines are taking share.

**February 2027: Siemens Energy and Bloom results.** For Siemens Energy, whether three-year lead times hold. For Bloom, whether the Starbase filing has become a contract, and what it says about its own factory capacity.

**Through the first quarter: the Starbase permit.** A decision from Texas regulators on the 4.3 GW application would be the first test of whether fuel cells can be permitted at the scale of a large power station.<sup class="cite"><a href="#fn12">12</a></sup>

**The next Cleanview update.** The share of planned capacity that is operating or under construction. It is 18% today.<sup class="cite"><a href="#fn3">3</a></sup>

<div class="takeaways">
<h3>The five things to remember</h3>
<ol>
<li><strong>The shortage is the machine, not the fuel.</strong> Large turbine makers hold order books equal to four to six years of shipments.</li>
<li><strong>Most on-site power is still a plan.</strong> More than 115 GW is announced. Under 5 GW is running.</li>
<li><strong>The build is being re-routed, not cancelled.</strong> Engines, small turbines and fuel cells ship sooner, and their makers are reporting the growth.</li>
<li><strong>Speed costs about double.</strong> On-site power runs roughly $90 to $150 per megawatt-hour against $45 to $60 from the Texas grid.</li>
<li><strong>Less efficient machines burn more gas.</strong> The equipment that is available needs a third to a half more fuel per megawatt-hour than the equipment that was planned.</li>
</ol>
</div>

## References

<ol class="refs">
<li id="fn1"><span class="src">GE Vernova</span>: third quarter 2026 results, October 28, 2026. Gas equipment backlog of 64 GW, slot reservations of 58 GW, 11 GW signed and 5 GW shipped in the quarter, year-end target of at least 130 GW, total backlog of $197 billion. <a href="https://www.sec.gov/Archives/edgar/data/0001996810/000199681026000162/gevpressrelease3q26.htm" target="_blank" rel="noopener">sec.gov</a></li>
<li id="fn2"><span class="src">Utility Dive</span>: Siemens Energy's gas turbine backlog nears 70 GW as company expands manufacturing, August 10, 2026. Backlog of 69 GW, 15 GW booked in the quarter, 15 to 16 GW of deliveries this year, lead times of three years or more. <a href="https://www.utilitydive.com/news/siemens-gas-turbine-backlog-nears-70-gw-as-company-expands-manufacturing/827390/" target="_blank" rel="noopener">utilitydive.com</a></li>
<li id="fn3"><span class="src">MIT Technology Review</span>: Data centers are getting their own natural gas power plants, November 24, 2026, citing Cleanview data as of October 2026. More than 115 GW planned, 4.9 GW operating, 15.8 GW under construction. <a href="https://www.technologyreview.com/2026/11/24/1149622/data-centers-natural-gas/" target="_blank" rel="noopener">technologyreview.com</a></li>
<li id="fn4"><span class="src">RBC Capital Markets</span>: Natural gas powers the data center boom, May 14, 2026. About 101 GW of announced on-site gas, the split by equipment type, and a forecast of about 6.1 Bcf/d of data center gas demand by 2030. <a href="https://www.rbccm.com/en/insights/2026/05/natural-gas-powers-the-data-center-boom" target="_blank" rel="noopener">rbccm.com</a></li>
<li id="fn5"><span class="src">TechCrunch</span>, reporting BloombergNEF, April 27, 2026. Combined cycle plant cost of less than $1,500 per kW in 2023 and $2,157 in 2025, construction taking 23% longer, turbines up to 30% of plant cost. <a href="https://techcrunch.com/2026/04/27/data-center-demand-drives-66-surge-in-natural-gas-power-plant-costs/" target="_blank" rel="noopener">techcrunch.com</a></li>
<li id="fn6"><span class="src">Cleanview</span>: Bypassing the Grid, 2026 report on on-site power for data centers. Share of the pipeline that is permitted or only announced, equipment maker shares, and the concentration in five states. <a href="https://cleanview.co/reports/behind-the-meter-data-centers" target="_blank" rel="noopener">cleanview.co</a></li>
<li id="fn7"><span class="src">SemiAnalysis</span>: How AI Labs Are Solving the Power Crisis, December 30, 2025. Build costs and lead times for engines and small turbines, combined cycle efficiency above 60%, fuel cell installation time. <a href="https://newsletter.semianalysis.com/p/how-ai-labs-are-solving-the-power" target="_blank" rel="noopener">semianalysis.com</a></li>
<li id="fn8"><span class="src">GR1D</span>: Bloom Energy Fuel Cells for AI Data Centers, November 2026. Levelized cost estimates by technology, fuel cell build cost from Rabobank and the EIA, heat rates including Bloom's measured median from EIA plant data, and Bloom's reported factory expansion. <a href="https://gr1d.us/insights/bloom-energy-fuel-cells-data-centers" target="_blank" rel="noopener">gr1d.us</a></li>
<li id="fn9"><span class="src">Wärtsilä</span>: press release, April 16, 2026. A 412 MW order of 40 engines for an Ohio data center, and more than 1.6 GW sold into the US data center market. <a href="https://www.wartsila.com/media/news/16-04-2026-wartsila-s-34sg-engine-makes-its-data-center-debut-with-new-412-mw-u-s-project-3740972" target="_blank" rel="noopener">wartsila.com</a></li>
<li id="fn10"><span class="src">Caterpillar</span>: second quarter 2026 results, August 4, 2026. Power generation sales of $3,098 million, up 29%. <a href="https://www.sec.gov/Archives/edgar/data/0000018230/000001823026000040/ex991toformcat2q2026earnin.htm" target="_blank" rel="noopener">sec.gov</a></li>
<li id="fn11"><span class="src">Bloom Energy</span>: second quarter 2026 results, July 28, 2026. Revenue of $1,065.4 million, up 165.5%, and 2026 revenue guidance of $3.9 billion to $4.2 billion. <a href="https://www.sec.gov/Archives/edgar/data/0001664703/000162828026050150/ex991_q226financialresults.htm" target="_blank" rel="noopener">sec.gov</a></li>
<li id="fn12"><span class="src">Chip Dispatch</span>, summarising Bloomberg's reporting, November 30, 2026. The November 13 Texas permit application for about 4.3 GW of Bloom fuel cells at Starbase, the absence of contract terms, and the separate 750 MW gas plant permit. <a href="https://chipdispatch.com/articles/spacex-permit-filing-reveals-plan-for-4-3-gw-of-bloom-fuel-cells" target="_blank" rel="noopener">chipdispatch.com</a></li>
</ol>

<p class="disclaimer"><strong>Disclaimer.</strong> This note is research and commentary, not investment advice. It is produced by Polygon Digital for informational and educational purposes only and is not a recommendation regarding any security. Views are our own as of the publication date. Order book figures from different manufacturers are not directly comparable: GE Vernova's total includes paid slot reservations, and Siemens Energy's figure is as of June 30. Tracker totals for planned capacity differ by source and date. Cost and gas use figures are third-party estimates and our own conversions from them. The Starbase fuel cell figure comes from a permit application, not a confirmed order. Verify against primary sources before relying on any figure here.</p>
