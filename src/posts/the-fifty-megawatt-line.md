---
title: "The fifty megawatt line: Sweden, Korea and Alberta now ration grid power by rule, and the rules all say bring your own or stay small"
date: 2026-12-13
photo: File:Electrical substation in Tuntorp 1.jpg
photo_alt: An electrical substation in Tuntorp, Sweden
photo_focus: 50% 50%
summary: Microsoft's planned 125 MW third data centre in Busan has reportedly stalled in Korea's new grid review, and the company is said to be weighing Japan instead. It is the first big name caught by a pattern now visible across three grids. Sweden froze connection decisions of 50 MW or more until June 2027, Korea is exempting AI data centres of 50 MW or less outside Seoul, and Alberta has handed out 1,200 MW against 27.6 GW of requests. We think the non-US build will split in two: campuses that bring matching generation, and many small sites under the line.
tags: power, ai-infra, capital
pillar: power
---

<p class="article-dek">On December 13, the Korea Economic Daily reported that Microsoft's planned third data centre in Busan, a 125 megawatt (MW) AI facility, has not cleared Korea's new power-system impact assessment, and that the company is weighing whether to shelve it and put the money into Japan.<sup class="cite"><a href="#fn5">5</a></sup><sup class="cite"><a href="#fn6">6</a></sup> Ten days earlier, Sweden's grid operator stopped issuing decisions on new connections of 50 MW or more until June 30, 2027.<sup class="cite"><a href="#fn1">1</a></sup> In Alberta, the first 1,200 MW for data centres is fully allocated and the next round has not opened.<sup class="cite"><a href="#fn11">11</a></sup></p>

<p class="lead">Our thesis in one sentence: outside the US, data centre power is now rationed by rule rather than by price, and the rules converge on one message, bring matching generation or stay under about 50 MW, so the next wave of non-US AI capacity will arrive either as self-powered campuses or as many small sites, and capital that wants neither will move across borders, as Microsoft is reported to be weighing.</p>

<div class="stat-band">
<div class="stat"><span class="stat-v">50 MW</span><span class="stat-l">The line in both Sweden's pause and Korea's draft exemption<sup class="cite"><a href="#fn1">1</a></sup><sup class="cite"><a href="#fn7">7</a></sup></span></div>
<div class="stat"><span class="stat-v">2.4x</span><span class="stat-l">Alberta's data centre requests against its peak demand<sup class="cite"><a href="#fn11">11</a></sup></span></div>
<div class="stat"><span class="stat-v">125 MW</span><span class="stat-l">Microsoft's stalled third Busan site, as reported<sup class="cite"><a href="#fn5">5</a></sup></span></div>
</div>

## What happened, in order

**June 9, 2026.** Alberta's Data Centre Regulation took effect. It applies to grid-connected data centres of 75 MW or more and tells the Alberta Electric System Operator (AESO) to process projects tethered to their own new generation ahead of those that are not.<sup class="cite"><a href="#fn11">11</a></sup>

**November 2026.** Korea's power-system impact assessment took full effect. It scores large new loads out of 100: 55 points for technical criteria, 45 for power self-sufficiency, economic contribution and national policy.<sup class="cite"><a href="#fn5">5</a></sup> On November 20, the science ministry published a draft decree that exempts AI data centres outside the Seoul capital region with contracted power of 50 MW or less. It considered 100 MW and kept 50.<sup class="cite"><a href="#fn7">7</a></sup><sup class="cite"><a href="#fn8">8</a></sup>

**December 3.** Svenska kraftnät, Sweden's grid operator, paused new preliminary decisions, connection decisions and significant changes to offered agreements for offtake of 50 MW or more, until June 30, 2027. The one exception is an applicant that creates new generation matching its consumption in the same geographic area.<sup class="cite"><a href="#fn1">1</a></sup>

**December 13.** Hankyung reported Microsoft's 125 MW Busan site stalled in the grid review. Microsoft already runs about 85 MW in the area and had reportedly aimed for a cluster of up to 400 MW. Microsoft has not commented.<sup class="cite"><a href="#fn5">5</a></sup>

## How big are the queues these rules are guarding?

Bigger than the grids. In Alberta, AESO's November connection list carried 62 data centre entries totalling 27,646 MW, against a peak of about 11,500 MW in early November: 2.4 times the whole province.<sup class="cite"><a href="#fn11">11</a></sup> We covered the Texas version of this in [the paper gigawatts](/blog/the-paper-gigawatts), where requests ran to more than five times the record peak.

In Korea, KEPCO data cited by Hankyung puts 61,788 MW of data centre demand in developers' preliminary notices outside the capital region, 60.4% of the total.<sup class="cite"><a href="#fn5">5</a></sup> That implies about 102,300 MW in all, slightly more than the country's record market demand of 97.1 gigawatts (GW), set on August 20, 2024.<sup class="cite"><a href="#fn9">9</a></sup> This summer's high was 95.3 GW on August 7.<sup class="cite"><a href="#fn10">10</a></sup>

Sweden's queue is broader. About 26,700 MW of new demand is waiting for review against a national peak of roughly 25,000 MW, according to Reuters.<sup class="cite"><a href="#fn2">2</a></sup> Data centres account for 8,200 MW of it, 6,000 MW of that in SE3, the Stockholm price zone.<sup class="cite"><a href="#fn4">4</a></sup> About 2,750 MW of pending cases are hit directly by the pause, and a further 6,900 MW could be affected before it ends.<sup class="cite"><a href="#fn2">2</a></sup><sup class="cite"><a href="#fn3">3</a></sup>

<figure class="fig">
<p class="fig-title">In three grids, the data centre queue is now as large as the grid itself, or larger</p>
<p class="fig-sub">Requested large-load capacity divided by each grid&#39;s peak demand, multiple (x)</p>
<svg viewBox="0 0 700 216" role="img" aria-label="In three grids, the data centre queue is now as large as the grid itself, or larger. Requested large-load capacity divided by each grid&#39;s peak demand, multiple (x)" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Alberta, data centres</text><rect x="250" y="11.879999999999999" width="314" height="30.240000000000002" fill="currentColor"/><text x="574" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">2.4x</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Sweden, all new large loads</text><rect x="250" y="65.88" width="139.99166666666667" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="399.9916666666667" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">1.07x</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Korea, data centre notices</text><rect x="250" y="119.88" width="137.37500000000003" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="397.375" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">1.05x</text><text x="236" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Sweden, data centres only</text><rect x="250" y="173.88" width="43.175000000000004" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="303.175" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">0.33x</text></svg>
<p class="fig-note">Alberta: 27,646 MW of data centre requests against a peak of about 11,500 MW. Korea: data centre demand in preliminary notices (61,788 MW is 60.4% of it, so about 102,300 MW in all) against the 97.1 GW record of August 2024. Sweden: 26,700 MW of queued new demand of all kinds, and 8,200 MW of data centres alone, against a peak of about 25,000 MW. Polygon Digital arithmetic.</p>
<figcaption>Source: AESO November 2026 connection list via Politically Centered, November 17, 2026; KEPCO data via Hankyung and Chip Dispatch, December 13, 2026; Kyunghyang Shinmun, June 25, 2026; Reuters via Investing.com, December 3, 2026; i10x, December 4, 2026</figcaption>
</figure>

A queue larger than the grid is not a forecast. It is a list of options that cost little to hold. When an operator cannot study all of them, it has three tools: raise the price of a place in line, close the line, or change who goes first. The US has mostly reached for the first, through capacity prices and full-cost tariffs (see [the full cost](/blog/the-full-cost)). Sweden, Korea and Alberta have reached for the second and third.

## Why do the rules all land near 50 MW?

Because that is where the queues stop being manageable one project at a time. Korea's ministry considered an exemption of 100 MW and kept 50, reasoning that most gigawatt-scale projects would be excluded either way and that operators lose most of their time in the non-technical part of the review.<sup class="cite"><a href="#fn7">7</a></sup> Sweden says large users often set up quickly while their power needs are very large.<sup class="cite"><a href="#fn2">2</a></sup> A line near 50 MW lets the many small requests through and sends every large one to a study, a generation test or a wait.

The size lines are close to identical. Sweden's pause starts at 50 MW. Korea's exemption stops at 50 MW of contracted power, which Gigawatt Asia estimates supports about 33 MW of IT load at a design ratio of 1.5.<sup class="cite"><a href="#fn8">8</a></sup> Alberta's rule starts at 75 MW, and so does its 2% levy on computer equipment, effective December 31, 2026, with lower rates for projects that bring their own power.<sup class="cite"><a href="#fn11">11</a></sup>

<figure class="fig">
<p class="fig-title">Microsoft&#39;s stalled Busan site is two and a half times the size Korea waves through</p>
<p class="fig-sub">Size of Microsoft&#39;s planned third Busan data centre against the size lines in each grid&#39;s new rules, megawatts (MW)</p>
<svg viewBox="0 0 700 216" role="img" aria-label="Microsoft&#39;s stalled Busan site is two and a half times the size Korea waves through. Size of Microsoft&#39;s planned third Busan data centre against the size lines in each grid&#39;s new rules, megawatts (MW)" xmlns="http://www.w3.org/2000/svg"><text x="236" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Microsoft Busan, third site</text><rect x="250" y="11.879999999999999" width="314" height="30.240000000000002" fill="currentColor"/><text x="574" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">125 MW</text><text x="236" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Alberta rule applies from</text><rect x="250" y="65.88" width="188.4" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="448.4" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">75 MW</text><text x="236" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Sweden pause applies from</text><rect x="250" y="119.88" width="125.60000000000001" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="385.6" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">50 MW</text><text x="236" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Korea exemption, up to</text><rect x="250" y="173.88" width="125.60000000000001" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="385.6" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">50 MW</text></svg>
<p class="fig-note">Korea&#39;s draft decree exempts AI data centres outside the capital region at 50 MW of contracted power or less. Sweden&#39;s pause covers offtake of 50 MW or more. Alberta&#39;s regulation applies to grid-connected data centres of 75 MW or more.</p>
<figcaption>Source: Chip Dispatch citing Hankyung, December 13, 2026; Kyunghyang Shinmun, November 20, 2026; Svenska kraftnät, December 3, 2026; Alberta Data Centre Regulation via Politically Centered, November 17, 2026</figcaption>
</figure>

Microsoft's site is two and a half times Korea's line and sits outside the capital region, in Busan's Gangseo district.<sup class="cite"><a href="#fn5">5</a></sup> Under the draft decree, it would have needed to be 50 MW or smaller to skip the review. For expansions the test is total contracted power after the work, so a 40 MW site adding 20 MW does not qualify.<sup class="cite"><a href="#fn8">8</a></sup> The line cannot be gamed by staging one campus. It can be gamed by building separate campuses.

## Does the line move capacity, or just shrink it?

In Korea it moves it, and the data shows the filter working. From August 2024 to March 27, 2026, 522 of 736 data centre applications for first-stage review were in the capital region. In the main review, 58.3% of capital-region applications failed. Outside the capital, 26 of 29 passed.<sup class="cite"><a href="#fn8">8</a></sup> KEPCO data shows 77.3% of the power actually supplied to Korean data centres sits in the capital region, while most of the requested demand is outside it.<sup class="cite"><a href="#fn5">5</a></sup>

<figure class="fig">
<p class="fig-title">Korea&#39;s grid test is a location filter: most capital-region data centres failed it</p>
<p class="fig-sub">Share of data centre applications passing the main power-system impact review, August 2024 to March 27, 2026, percent</p>
<svg viewBox="0 0 700 120" role="img" aria-label="Korea&#39;s grid test is a location filter: most capital-region data centres failed it. Share of data centre applications passing the main power-system impact review, August 2024 to March 27, 2026, percent" xmlns="http://www.w3.org/2000/svg"><text x="236" y="34.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Outside the capital region</text><rect x="250" y="13.2" width="314" height="33.6" fill="currentColor" fill-opacity="0.32"/><text x="574" y="34.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">89.7%</text><text x="236" y="94.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Seoul capital region</text><rect x="250" y="73.2" width="145.9732441471572" height="33.6" fill="currentColor"/><text x="405.9732441471572" y="94.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">41.7%</text></svg>
<p class="fig-note">58.3% of capital-region applications failed the main review; outside the capital region 26 of 29 passed. 522 of 736 first-stage applications were in the capital region.</p>
<figcaption>Source: Gigawatt Asia, December 4, 2026, citing Money Today and climate ministry data obtained by lawmaker Lee Jung-heon</figcaption>
</figure>

The catch is that the exemption rewards small sites, and small sites cluster where the customers are. In Gigawatt Asia's tracker, 9 of Korea's 12 sites at or below 50 MW are in Seoul, Incheon or Gyeonggi.<sup class="cite"><a href="#fn8">8</a></sup> Busan, Ulsan and South Gyeongsang lead the non-capital queue with 18,462 MW across 189 applications.<sup class="cite"><a href="#fn5">5</a></sup> Those are the regions the policy wants to fill, and the Microsoft story says the large projects headed there still run into the review.

Sweden's version is starker, because its exception is generation rather than geography. A large user that brings new production matched to its load "within the right geographic area" can still be served.<sup class="cite"><a href="#fn1">1</a></sup> Everyone else waits at least until July 2027. Alberta's rules say the same with a queue position: tethered projects go first, and the province's own page says projects that bring their own supply are prioritized.<sup class="cite"><a href="#fn12">12</a></sup> Its first 1,200 MW went to two projects: 970 MW for the Meta-linked GLDC project in Sturgeon County and 230 MW for Keephills Data Centre Phase I.<sup class="cite"><a href="#fn11">11</a></sup> That is 4.3% of the November request list.

Ireland got there first. Data centres went from 5% of Irish electricity demand in 2015 to 21% in 2023.<sup class="cite"><a href="#fn13">13</a></sup> The regulator's December 2025 policy now requires new data centres to install dispatchable on-site generation or storage and sell power back to the grid, with at least 80% renewable energy on a six-year glide path. Offers take about 7.5 months when the matching generation is already through its own process, and 18 months when it has only just applied.<sup class="cite"><a href="#fn14">14</a></sup> The time penalty is the price of arriving without your own plant.

## Who is forced to act?

**Developers above the line.** In Sweden and Alberta, a large campus now needs a generation plan to get a decision at all. In practice that means gas in Alberta and new wind, hydro or nuclear contracts in Sweden. It is the same detour we described in [the turbine queue](/blog/the-turbine-queue): the grid shortage turns into a demand for machines.

**Hyperscalers choosing countries.** A 125 MW building is not large by hyperscaler standards. If it cannot clear a review in Busan, the next tranche goes where the review is faster or absent. Microsoft said in April it would invest $10 billion in Japan from 2026 through 2029, which is why Japan is the reported alternative.<sup class="cite"><a href="#fn5">5</a></sup> Grid rules are becoming a factor in where AI capacity lands, alongside chips, tariffs and land.

**Grid operators and ministries.** Korea's draft decree is open for comment until December 30, and the Special Act behind it takes effect on March 10, 2027.<sup class="cite"><a href="#fn8">8</a></sup> Sweden will use the pause to study what it can require of large users.<sup class="cite"><a href="#fn1">1</a></sup> Each has a choice: hold the line, or raise it and absorb the transmission bill.

## What would change our view

- **A priced allocation in Sweden.** If Svenska kraftnät ends the pause with an auction or a capacity fee rather than a generation test, the rationing turns into a price signal, the US model, and our "bring your own" split weakens.
- **Korea raising the exemption to 100 MW.** It was considered and rejected.<sup class="cite"><a href="#fn7">7</a></sup> A reversal before March would mean the line was a bargaining position, not a limit.
- **Microsoft clearing the Busan review as filed.** That would show the review delays large projects rather than stopping them, and the cross-border shift would be a negotiating story.
- **A large untethered allocation in Alberta.** If AESO's next intake hands out gigawatts to projects without their own generation, the province is pricing, not rationing.

## What to watch

- **December 30, 2026:** the comment deadline on Korea's draft decree, including the 50 MW exemption.<sup class="cite"><a href="#fn8">8</a></sup>
- **December 31, 2026:** Alberta's 2% levy on equipment at grid-connected data centres of 75 MW or more takes effect.<sup class="cite"><a href="#fn11">11</a></sup>
- **Before year end:** AESO's final Phase 2 large-load allocation documents and first intake, expected "this fall" but not posted as of mid-November.<sup class="cite"><a href="#fn11">11</a></sup>
- **March 10, 2027:** Korea's AI data centre Special Act takes effect.<sup class="cite"><a href="#fn8">8</a></sup>
- **June 30, 2027:** the end of Sweden's pause, and the first test of what it will now demand from large loads.<sup class="cite"><a href="#fn1">1</a></sup>

<div class="takeaways">
<h3>The five things to remember</h3>
<ol>
<li><strong>The stall.</strong> Microsoft's 125 MW third Busan site has reportedly not cleared Korea's grid review, and Japan is the reported alternative.</li>
<li><strong>The line.</strong> Sweden pauses decisions at 50 MW and up. Korea exempts sites outside Seoul at 50 MW and below. Alberta's rule starts at 75 MW.</li>
<li><strong>The queues.</strong> Alberta's data centre requests are 2.4 times its peak. Korea's notices and Sweden's large-load queue are each a little above theirs.</li>
<li><strong>The exception.</strong> In Sweden, Alberta and Ireland, the way past the gate is to bring matching generation.</li>
<li><strong>The split.</strong> We expect self-powered campuses above the line, many small sites below it, and capital moving across borders when neither works.</li>
</ol>
</div>

## References

<ol class="refs">
<li id="fn1"><span class="src">Svenska kraftnät</span>: Besked om nya stora elanslutningar pausas för att värna elförsörjningen (press release), December 3, 2026. <a href="https://via.tt.se/pressmeddelande/4672000/besked-om-nya-stora-elanslutningar-pausas-for-att-varna-elforsorjningen" target="_blank" rel="noopener">via.tt.se</a></li>
<li id="fn2"><span class="src">Reuters via Investing.com</span>: Sweden pauses large data center grid approvals until mid-2027, December 3, 2026. <a href="https://www.investing.com/news/world-news/sweden-pauses-large-data-center-grid-approvals-until-mid2027-5064757" target="_blank" rel="noopener">investing.com</a></li>
<li id="fn3"><span class="src">IndustryRadar</span>: Data centre rush makes Sweden pause new 50 MW grid connections, December 7, 2026. <a href="https://industryradar.com/sweden/data-centre-rush-makes-sweden-pause-new-50-mw-grid-connections/" target="_blank" rel="noopener">industryradar.com</a></li>
<li id="fn4"><span class="src">i10x</span>: Sweden data centers hit grid pause until June 2027 with 8.2 GW in the queue, December 4, 2026, citing Svenska kraftnät queue statistics as of November 1, 2026. <a href="https://i10x.ai/news/sweden-data-centers-grid-connection-pause-2027-svenska-kraftnat" target="_blank" rel="noopener">i10x.ai</a></li>
<li id="fn5"><span class="src">Chip Dispatch</span>: Microsoft may shelve 125 MW Busan AI site as grid review stalls, by Sophie Lindqvist, December 13, 2026, citing the Korea Economic Daily (Hankyung) and KEPCO data. <a href="https://chipdispatch.com/articles/microsoft-may-shelve-125-mw-busan-ai-site-as-grid-review-stalls" target="_blank" rel="noopener">chipdispatch.com</a></li>
<li id="fn6"><span class="src">KED Global</span>: Microsoft weighs shifting AI data center investment from Korea to Japan, December 13, 2026. <a href="https://www.kedglobal.com/tech,-media-telecom/newsView/ked202612130004" target="_blank" rel="noopener">kedglobal.com</a></li>
<li id="fn7"><span class="src">Kyunghyang Shinmun</span>: Government to exempt non-capital-region AI data centers up to 50 MW from power system impact assessments, by Lee Hye-ri, November 20, 2026. <a href="https://www.khan.co.kr/en/article/202611201533007" target="_blank" rel="noopener">khan.co.kr</a></li>
<li id="fn8"><span class="src">Gigawatt Asia</span>: Korea is waiving the grid test for small AI data centres outside Seoul, Issue 4, December 4, 2026, citing the draft decree, Money Today and climate ministry data. <a href="https://gwasia.substack.com/p/korea-is-waiving-the-grid-test-for" target="_blank" rel="noopener">gwasia.substack.com</a></li>
<li id="fn9"><span class="src">Kyunghyang Shinmun</span>: summer power demand outlook, June 25, 2026 (record of 97.1 GW on August 20, 2024). <a href="https://www.khan.co.kr/en/article/202606252319017" target="_blank" rel="noopener">khan.co.kr</a></li>
<li id="fn10"><span class="src">pv magazine</span>: South Korea posts fifth-highest power demand on record amid heat, by Brian Publicover, September 3, 2026. <a href="https://www.pv-magazine.com/2026/09/03/south-korea-posts-fifth-highest-power-demand-on-record-amid-heat/" target="_blank" rel="noopener">pv-magazine.com</a></li>
<li id="fn11"><span class="src">Politically Centered</span>: Data centre requests in Alberta now total 27.6 gigawatts, more than twice the province's peak demand, November 17, 2026, citing AESO's November 2026 connection project list and the Data Centre Regulation. <a href="https://politicallycenteredpodcast.substack.com/p/data-centre-requests-in-alberta-now" target="_blank" rel="noopener">substack.com</a></li>
<li id="fn12"><span class="src">Government of Alberta</span>: Data centres and the grid, accessed December 13, 2026. <a href="https://www.alberta.ca/datacentres/grid" target="_blank" rel="noopener">alberta.ca</a></li>
<li id="fn13"><span class="src">Commission for Regulation of Utilities (Ireland)</span>: New electricity connection policy for data centres, February 18, 2025. <a href="https://www.cru.ie/about-us/news/new-electricity-connection-policy-for-data-centre/" target="_blank" rel="noopener">cru.ie</a></li>
<li id="fn14"><span class="src">Addleshaw Goddard</span>: New policy direction for data centre developers in Ireland, November 24, 2026. <a href="https://www.addleshawgoddard.com/en/insights/insights-briefings/2026/infrastructure-projects-energy/new-policy-direction-data-centre-developers-ireland/" target="_blank" rel="noopener">addleshawgoddard.com</a></li>
</ol>

<p class="disclaimer"><strong>Disclaimer.</strong> This note is research and commentary, not investment advice. The queue-to-peak multiples, Korea's implied total of about 102,300 MW, the 4.3% Alberta allocation share and the pass rate of 41.7% for capital-region applications are Polygon Digital's own arithmetic on the cited figures. Korea's 97.1 GW record is market demand; total demand including off-market solar and contracts runs higher. The Microsoft Busan report rests on a single Hankyung story citing unnamed sources, and Microsoft has not commented. Sweden's queue figures come from Reuters and trade press, not the Svenska kraftnät release itself. Alberta figures come from a secondary summary of AESO's list. Views are as of the publication date.</p>
