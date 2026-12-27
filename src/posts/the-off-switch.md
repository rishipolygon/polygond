---
title: "The off switch: Texas ended a grid discount for new data centres, not old ones"
date: 2026-12-26
photo: File:Transmission towers at sunset in East Texas.jpg
photo_alt: Electricity transmission towers at sunset in East Texas
photo_focus: 50% 50%
summary: Large power users in Texas could skip most of their grid bill by switching off for a few summer hours. On December 17 the state changed the rule, and many reports called the trick dead. We think it survives for sites already connected and is gone for big new ones, which leaves Texas with less voluntary help at the peak just as its largest users arrive.
tags: power, ai-infra
pillar: power
---

<p class="article-dek">For decades, big power users in Texas could shrink next year's grid bill by switching off during four short summer peaks.<sup class="cite"><a href="#fn2">2</a></sup> On December 17 the state's utility commission voted to count twelve monthly peaks instead, and to put a 15-year minimum bill on large new sites.<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn5">5</a></sup> The headlines said the discount is over. The order is more selective than that.</p>

<p class="lead">Our thesis in one sentence: Texas has not ended peak dodging, it has reserved it for sites already on the grid, and because the largest of them are starting to be leased to AI tenants with little reason to switch off, the state's voluntary cushion at the peak will shrink.</p>

<div class="stat-band">
<div class="stat"><span class="stat-v">85%</span><span class="stat-l">Share of contracted power a new site of 75 MW or more pays for, at minimum, for 15 years<sup class="cite"><a href="#fn1">1</a></sup></span></div>
<div class="stat"><span class="stat-v">$139</span><span class="stat-l">Reward per MWh for switching off under the new rule, down from $366 (our arithmetic)<sup class="cite"><a href="#fn2">2</a></sup></span></div>
<div class="stat"><span class="stat-v">~2 GW</span><span class="stat-l">Most that flexible users cut together at the 2026 summer peaks<sup class="cite"><a href="#fn2">2</a></sup></span></div>
</div>

## How did the discount work?

High-voltage lines are paid for by everyone who uses them. In ERCOT, the grid that covers most of Texas, that bill is about $6 billion in 2026.<sup class="cite"><a href="#fn3">3</a></sup> It has been shared out by looking at who was drawing power in four 15-minute windows, one each in June, July, August and September. The industry calls this 4CP, for four coincident peaks.<sup class="cite"><a href="#fn2">2</a></sup>

A household cannot plan around that. A bitcoin mine can. At the October 2026 rate charged by Oncor, the utility that serves Dallas, a site that is off in every window saves about $75,000 a year for each megawatt (MW).<sup class="cite"><a href="#fn2">2</a></sup> The commission's order says it plainly: a user could "avoid transmission costs altogether".<sup class="cite"><a href="#fn1">1</a></sup>

The bill does not vanish. It moves to everyone else. If 2 gigawatts (GW, or 2,000 MW) escape at that rate, about $150 million a year lands on other customers (our arithmetic).

## What did Texas actually change?

Two things, and they do different jobs.

**Twelve peaks instead of four.** One 30-minute window now counts in every month.<sup class="cite"><a href="#fn1">1</a></sup> The first measurement year is already running, but bills change later: ERCOT's first twelve-peak report is due in December 2027.<sup class="cite"><a href="#fn1">1</a></sup> It makes dodging harder, because winter peaks come at a different time of day. The December, January and February peaks last winter began between 7 and 8 in the morning, not in the late afternoon.<sup class="cite"><a href="#fn2">2</a></sup>

<figure class="fig">
<p class="fig-title">Twelve peaks take more than twice as many hours to dodge as four</p>
<p class="fig-sub">Hours a year a large user would have to switch off to avoid every peak, based on January 2023 to September 2026</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Twelve peaks take more than twice as many hours to dodge as four. Hours a year a large user would have to switch off to avoid every peak, based on January 2023 to September 2026" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">4 peaks, seven-day forecast</text><rect x="250" y="11.879999999999999" width="83.05806451612904" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="343.05806451612904" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">205</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">4 peaks, next-day forecast</text><rect x="250" y="65.88" width="111.41935483870968" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="371.4193548387097" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">275</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">12 peaks, seven-day forecast</text><rect x="250" y="119.88" width="219.19225806451615" height="30.240000000000002" fill="currentColor"/><text x="479.1922580645162" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">541</text><text x="236" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">12 peaks, next-day forecast</text><rect x="250" y="173.88" width="314" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">775</text></svg>
<p class="fig-note">The hours depend on which demand forecast the user follows.</p>
<figcaption>Source: Grid Status, December 2026</figcaption>
</figure>

**A minimum bill for big new sites.** A site of 75 MW or more seeking a new connection pays on the highest of three numbers: 85% of the power it contracted for, its own highest demand at any time in the year, or its demand at the twelve peaks.<sup class="cite"><a href="#fn1">1</a></sup> It owes 180 monthly payments, and they start when the lines are ready, even if the site is not.<sup class="cite"><a href="#fn1">1</a></sup> This binds customers of investor-owned utilities such as Oncor. City utilities and co-ops are charged on a similar basis, but decide for themselves how to pass it on.<sup class="cite"><a href="#fn1">1</a></sup>

The second number in that list has had little attention, and it matters most. If a new site runs at its full contracted power even once in the year, it pays on 100%. The 15% gap between contract and minimum is room for a site that builds less than it asked for. It is not a reward for switching off.

<figure class="fig">
<p class="fig-title">Same grid, same peaks: a new site pays, an existing one can still get to zero</p>
<p class="fig-sub">Yearly transmission charge per megawatt for a site that switches off at all 12 peaks, US dollars</p>
<svg viewBox="0 0 700 162" role="img" aria-label="Same grid, same peaks: a new site pays, an existing one can still get to zero. Yearly transmission charge per megawatt for a site that switches off at all 12 peaks, US dollars" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Existing site</text><rect x="250" y="11.879999999999999" width="2" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="262" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$0</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">New site, not yet running</text><rect x="250" y="65.88" width="266.9" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="526.9" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$63,852</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">New site, runs at full contract</text><rect x="250" y="119.88" width="314" height="30.240000000000002" fill="currentColor"/><text x="574" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$75,120</text></svg>
<p class="fig-note">Assumes Oncor&#39;s October 2026 rate of $6.26 per kW a month holds for a year. New means a site of 75 MW or more seeking a new connection.</p>
<figcaption>Source: PUCT Project 58000 order; Grid Status for Oncor&#39;s October 2026 rate; Polygon Digital arithmetic</figcaption>
</figure>

For existing sites, the picture is different. The commission refused to write an explicit exemption for them. But its formula only covers customers seeking a new or expanded connection, and the order says the connection standard behind it "applies to an expansion and not to the existing load".<sup class="cite"><a href="#fn1">1</a></sup> A site that expands pays the minimum on the added power, on top of its demand at the twelve peaks, up to its total connection size.<sup class="cite"><a href="#fn1">1</a></sup>

Oncor told the commission that large computing customers already connected have no minimum billing obligation, and asked for a way to let them opt in to one. The commission said no.<sup class="cite"><a href="#fn1">1</a></sup>

The grid's independent market monitor saw this coming in August. It backed the minimum bill, but warned that it "does nothing to address existing loads".<sup class="cite"><a href="#fn4">4</a></sup>

## Is it still worth switching off?

For a miner, yes. This is where we part ways with the reports that called the practice finished.

Grid Status, a power data firm, estimates that catching all twelve peaks would take about 541 hours a year off, against 205 hours for four.<sup class="cite"><a href="#fn2">2</a></sup> The prize for doing it perfectly is the same $75,000 per MW. So the reward per hour falls from about $366 per megawatt-hour (MWh) to $139.

Now compare that with what the hour is worth. Bitcoin mining revenue was about $21 a day on December 11 for each unit of computing power (a petahash per second).<sup class="cite"><a href="#fn7">7</a></sup> On a common machine, the Antminer S21, that works out at about $50 per MWh before paying for electricity.<sup class="cite"><a href="#fn8">8</a></sup> Even a cautious miner who switches off for 775 hours earns about $97 per MWh for doing so, nearly twice what mining brings in.

<figure class="fig">
<p class="fig-title">Dodging the peaks still pays a bitcoin miner, but not an AI tenant</p>
<p class="fig-sub">US dollars per megawatt-hour: grid charge saved for each hour switched off, against a guide to what the hour is worth to each user</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Dodging the peaks still pays a bitcoin miner, but not an AI tenant. US dollars per megawatt-hour: grid charge saved for each hour switched off, against a guide to what the hour is worth to each user" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Reward, old rule (4 peaks)</text><rect x="250" y="11.879999999999999" width="314" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$366</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Reward, new rule (12 peaks)</text><rect x="250" y="65.88" width="119.25136612021858" height="30.240000000000002" fill="currentColor"/><text x="379.25136612021856" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$139</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Bitcoin miner&#39;s revenue</text><rect x="250" y="119.88" width="42.896174863387984" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="302.89617486338796" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$50</text><text x="236" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">AI tenant&#39;s rent alone</text><rect x="250" y="173.88" width="193.89071038251367" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="453.8907103825137" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$226</text></svg>
<p class="fig-note">Reward uses Oncor&#39;s October 2026 rate and 205 hours a year (old rule) or 541 (new rule). Miner revenue is before power costs. AI rent is per MW of computing load. It is owed even when idle, so it is a floor on what the tenant expects an hour to be worth, not the cost of switching off.</p>
<figcaption>Source: Polygon Digital arithmetic from Grid Status (Oncor rate and curtailment hours), TokenPost, ASIC Miner Value and Riot Platforms</figcaption>
</figure>

An AI tenant faces the opposite sum. Riot Platforms, one of the largest miners in Texas, has leased its whole Corsicana site to an unnamed AI lab: 910 MW of computing load at about $1.8 billion a year.<sup class="cite"><a href="#fn6">6</a></sup> That is about $226 per MWh in rent alone, for the land and power connection. Rent is owed even when the machines are off,<sup class="cite"><a href="#fn6">6</a></sup> so it is not the cost of an idle hour. It is a rough floor on what the tenant expects each hour of computing to be worth, before chips and power. That floor is already above $139, which leaves little reason to go dark.

## Why does this matter for the grid?

Because two of the biggest sites that switch off are being leased, in whole or in part, to an AI lab.

On the four peak days of 2026, registered flexible users fell from about 5 GW earlier in the day to about 3 GW in the afternoon. Riot's Corsicana mine alone cut an average of 462 MW.<sup class="cite"><a href="#fn2">2</a></sup> That is close to a quarter of the 2 GW. The new tenant takes over in stages: 400 MW in September 2027, 200 MW in January 2028 and 310 MW in July 2028.<sup class="cite"><a href="#fn6">6</a></sup>

A second cluster at Rockdale, where Riot and Bitdeer both mine, cut an average of 579 MW.<sup class="cite"><a href="#fn2">2</a></sup> Riot has leased 191 MW of computing load there to the same AI lab.<sup class="cite"><a href="#fn12">12</a></sup>

So the mechanism runs like this:

1. **Old flexible sites** keep the discount but are worth more as AI campuses, so they convert and stop switching off.
2. **New large sites** save nothing on the grid charge by switching off, though high power prices may still move them.
3. **The peak** loses voluntary cuts from both ends, and the grid has to cover it with power plants, batteries or orders to disconnect.

The Texas Blockchain Council, which speaks for miners, made a version of this argument in August. For a customer fully tied to the minimum, it said, the benefit of responding "can fall to zero".<sup class="cite"><a href="#fn9">9</a></sup> The commission's answer was that flexibility should not cut the link between the cost of the lines and the duty to pay for them.<sup class="cite"><a href="#fn1">1</a></sup> We think both are right. The rule is fairer on cost, and it buys less help.

## Who has to act?

**Developers of new campuses** have to ask for the right size. At today's rate, 1 GW of contracted power carries a minimum charge of about $64 million a year. It also needs security worth 60 months of that, or about $319 million (our arithmetic).<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn2">2</a></sup> A funded AI campus can carry that. On Corsicana's numbers the full charge is about 4% of rent. A speculative one may not. In <a href="/blog/the-vacant-slot">The vacant slot</a> we found that most of the firm grid positions claimed by four listed former miners had no tenant named.

**Miners staying put** have to rebuild their schedules for winter mornings, and quickly. The first measurement year began on October 1, before the rule existed.<sup class="cite"><a href="#fn1">1</a></sup> Voltus, a demand response company, objected that nobody could have acted on the October peak, because the date was first proposed on November 24.<sup class="cite"><a href="#fn10">10</a></sup>

**Smaller projects** gain an edge. A new 74 MW site falls under the threshold, so it can still dodge up to $5.6 million a year (our arithmetic). Grid Status also expects sites below the line to look more attractive.<sup class="cite"><a href="#fn2">2</a></sup> We described the same pull in <a href="/blog/the-fifty-megawatt-line">The fifty megawatt line</a>.

**Households** may come out ahead, if the new users arrive. Oncor's modelling put the saving at $15 to $35 a year for its average customer. That was for the stricter draft, with a 100% minimum for 20 years, and it assumed 35 to 60 GW of new large users.<sup class="cite"><a href="#fn3">3</a></sup>

## What would change our view

- **The cuts were in the wrong hours anyway.** This is the best case against us. The market monitor says peak dodging increasingly happens when power is not scarce.<sup class="cite"><a href="#fn4">4</a></sup> Grid Status notes that solar now holds down daytime prices.<sup class="cite"><a href="#fn2">2</a></sup> If so, losing it costs the grid little.
- **Winter gets better.** If miners now switch off on cold mornings, Texas gains help in a season when the old rule gave it none.
- **AI tenants prove flexible.** If large campuses cut load for high prices or run on their own generation at the peak, the loss is smaller than we expect.
- **Bitcoin recovers.** Mining revenue near three times today's level would make the new reward too small for miners too.

## What to watch

- **January 6, 2027:** the rule takes effect.<sup class="cite"><a href="#fn11">11</a></sup>
- **January and February 2027:** the first winter peaks with a known price on them. A visible drop at the mining sites around the morning or evening peak would support our view.
- **June 1, 2027:** the deadline for investor-owned utilities to apply to move large customers' rates to twelve peaks.<sup class="cite"><a href="#fn11">11</a></sup>
- **September 2027:** the first 400 MW at Corsicana is due to be handed over.<sup class="cite"><a href="#fn6">6</a></sup>
- **December 1, 2027:** ERCOT's first twelve-peak report is due.<sup class="cite"><a href="#fn1">1</a></sup>

<div class="takeaways">
<h3>The five things to remember</h3>
<ol>
<li><strong>The change.</strong> Texas will share out grid costs on twelve monthly peaks, not four summer ones. The first year of counting has begun.</li>
<li><strong>The split.</strong> New sites of 75 MW or more pay on at least 85% of contracted power for 15 years. Existing sites that do not expand appear able to dodge.</li>
<li><strong>The sum.</strong> Switching off earns about $139 per MWh, well above a miner's $50 but below the $226 an AI tenant pays in rent, a floor on what its hour is worth.</li>
<li><strong>The loss.</strong> Corsicana, which cut 462 MW on peak days, is being handed to an AI lab from September 2027.</li>
<li><strong>The doubt.</strong> Many of those cuts may have come when power was not scarce, so the grid may miss them less than we think.</li>
</ol>
</div>

## References

<ol class="refs">
<li id="fn1"><span class="src">Public Utility Commission of Texas</span>: Order adopting amendments to 16 TAC §25.192 and §25.193 and new §25.252, Project No. 58000, December 17, 2026. <a href="https://interchange.puc.texas.gov/search/documents/?controlNumber=58000&amp;itemNumber=89" target="_blank" rel="noopener">puc.texas.gov</a></li>
<li id="fn2"><span class="src">Grid Status</span>: Beyond the summer peaks: ERCOT's shift from 4CP to 12CP, December 2026. <a href="https://blog.gridstatus.io/ercot-shift-from-4cp-to-12cp/" target="_blank" rel="noopener">gridstatus.io</a></li>
<li id="fn3"><span class="src">Oncor Electric Delivery</span>: Analysis of residential rate impacts, Project No. 58000, November 19, 2026. <a href="https://interchange.puc.texas.gov/Documents/58000_71_1704020.PDF" target="_blank" rel="noopener">puc.texas.gov</a></li>
<li id="fn4"><span class="src">Potomac Economics, ERCOT independent market monitor</span>: Commentary on rulemaking for transmission cost recovery, Project No. 58000, August 11, 2026. <a href="https://interchange.puc.texas.gov/Documents/58000_36_1672833.PDF" target="_blank" rel="noopener">puc.texas.gov</a></li>
<li id="fn5"><span class="src">Utility Dive</span>: Texas to require large loads to pay transmission costs based on 85% of peak demand, December 21, 2026. <a href="https://www.utilitydive.com/news/texas-to-require-large-loads-to-pay-transmission-costs-based-on-85-of-peak/886432/" target="_blank" rel="noopener">utilitydive.com</a></li>
<li id="fn6"><span class="src">Riot Platforms</span>: Third quarter 2026 financial results and strategic highlights, November 2026. <a href="https://www.riotplatforms.com/riot-platforms-reports-third-quarter-2026-financial-results-and-strategic-highlights/" target="_blank" rel="noopener">riotplatforms.com</a></li>
<li id="fn7"><span class="src">TokenPost</span>: Bitcoin hashprice falls to about $21 per PH/s per day as competition rises, December 2026. <a href="https://www.tokenpost.com/news/investing/73295" target="_blank" rel="noopener">tokenpost.com</a></li>
<li id="fn8"><span class="src">ASIC Miner Value</span>: Bitmain Antminer S21 (200Th) specifications. <a href="https://www.asicminervalue.com/miners/bitmain/antminer-s21-200th" target="_blank" rel="noopener">asicminervalue.com</a></li>
<li id="fn9"><span class="src">Texas Blockchain Council</span>: Comments, Project No. 58000, August 11, 2026. <a href="https://interchange.puc.texas.gov/Documents/58000_41_1672899.PDF" target="_blank" rel="noopener">puc.texas.gov</a></li>
<li id="fn10"><span class="src">Voltus</span>: Comments, Project No. 58000, December 11, 2026. <a href="https://interchange.puc.texas.gov/Documents/58000_79_1709193.PDF" target="_blank" rel="noopener">puc.texas.gov</a></li>
<li id="fn11"><span class="src">Texas Tariff Watch</span>: Texas adopts 12CP and a 15-year minimum transmission bill for large loads, December 18, 2026. <a href="https://kwhbill.com/texas-tariff-watch/alert-004-project-58000-12cp-large-load/" target="_blank" rel="noopener">kwhbill.com</a></li>
<li id="fn12"><span class="src">Riot Platforms</span>: Q3 2026 earnings presentation, November 4, 2026. <a href="https://d2ghdaxqb194v2.cloudfront.net/2865/202130.pdf" target="_blank" rel="noopener">cloudfront.net (PDF)</a></li>
</ol>

<p class="disclaimer"><strong>Disclaimer.</strong> This note is research and commentary, not investment advice. Rewards per hour, charges per MW and per GW, security amounts, the $150 million shift and rent per MWh are Polygon Digital's own arithmetic. They assume Oncor's October 2026 rate holds, and that rate will change. Curtailment hours are Grid Status estimates from past forecasts. Mining revenue is a December 2026 reading and moves daily. Whether Corsicana's conversion will count as an expanded connection under the new rule is not public. The commission did not write an explicit exemption for existing sites, so our reading of how they are treated rests on the rule's formula, the order's explanation and the market monitor's comments on the earlier draft. Views are as of the publication date.</p>
