---
title: "The three-year clock: a shorter chip loan costs an AI campus more than its power"
date: 2026-12-22
photo: File:Technician with laptop working on server rack at NERSC.jpg
photo_alt: A technician with a laptop working on a rack of servers in a data centre
photo_focus: 50% 50%
summary: Some lenders want chip-backed loans to OpenAI repaid in as little as three years instead of five. We estimate what that would cost a 1 GW campus, and why power suppliers should care how their customers' chips are financed.
tags: capital, ai-infra, power
pillar: capital
---

<p class="article-dek">On Sunday, December 20, the Financial Times reported that some lenders want tougher terms on loans backed by the chips OpenAI uses, with contracts as short as three years. Five is typical. OpenAI declined to comment to the paper.<sup class="cite"><a href="#fn1">1</a></sup> It reads like a story about one company's credit. It also changes the arithmetic of an AI data centre more than any plausible move in the price of electricity.</p>

<p class="lead">Our thesis in one sentence: the length of the chip loan matters more to an AI campus than the price of its power. Some lenders are asking OpenAI for shorter terms while utilities write longer contracts, so where those terms are agreed, the utility stays exposed to the customer long after the chip lender has been repaid.</p>

<div class="stat-band">
<div class="stat"><span class="stat-v">3 years</span><span class="stat-l">Shortest loan term sought from OpenAI<sup class="cite"><a href="#fn1">1</a></sup></span></div>
<div class="stat"><span class="stat-v">$2.6B</span><span class="stat-l">Extra yearly payments at 1 GW (our estimate)<sup class="cite"><a href="#fn2">2</a></sup></span></div>
<div class="stat"><span class="stat-v">12 years</span><span class="stat-l">Median minimum in new large-load power tariffs<sup class="cite"><a href="#fn3">3</a></sup></span></div>
</div>

## What are the lenders asking for?

A chip-backed loan works like equipment finance. A company borrows to buy AI servers, a customer signs a contract to use them, and the payments repay the lender. The chips are the collateral. Deals of this kind had passed $230 billion by December, according to the FT.<sup class="cite"><a href="#fn1">1</a></sup>

Two things reportedly changed in the recent OpenAI talks. Some lenders asked for terms as short as three years. Private capital firms also want the debt fully repaid by the time each chip lease ends.<sup class="cite"><a href="#fn1">1</a></sup> The second request says what the first one is about: these lenders do not want to own a used chip, or depend on renting it out again.

The borrower explains part of it. OpenAI has no credit rating from the major agencies, is on course to lose about $45 billion this year, and plans to spend $600 billion on chips, computing power and infrastructure through 2030. It held about $130 billion of cash at the end of September.<sup class="cite"><a href="#fn1">1</a></sup> But some analysts told the paper the worry reaches beyond OpenAI, because chips lose value over time.<sup class="cite"><a href="#fn1">1</a></sup>

These are reported negotiating positions from unnamed people, not signed terms. What we can do is work out what they would cost.

<figure class="fig">
<p class="fig-title">Some lenders want OpenAI&#39;s chip debt back in three years, while new utility contracts run a median of twelve</p>
<p class="fig-sub">Length of commitment, years</p>
<svg viewBox="0 0 700 324" role="img" aria-label="Some lenders want OpenAI&#39;s chip debt back in three years, while new utility contracts run a median of twelve. Length of commitment, years" xmlns="http://www.w3.org/2000/svg"><text x="246" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">OpenAI chip debt, lenders&#39; ask</text><rect x="260" y="11.879999999999999" width="65.14285714285714" height="30.240000000000002" fill="currentColor"/><text x="335.1428571428571" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">3</text><text x="246" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Chip-backed loan, typical</text><rect x="260" y="65.88" width="108.57142857142857" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="378.57142857142856" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">5</text><text x="246" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">CoreWeave, Meta loan, Dec 2026</text><rect x="260" y="119.88" width="130.28571428571428" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="400.2857142857143" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">6</text><text x="246" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Utility tariffs before 2025</text><rect x="260" y="173.88" width="108.57142857142857" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="378.57142857142856" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">5</text><text x="246" y="247.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Utility tariffs since 2025</text><rect x="260" y="227.88" width="260.57142857142856" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="530.5714285714286" y="247.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">12</text><text x="246" y="301.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Dominion GS-5</text><rect x="260" y="281.88" width="304" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="574" y="301.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">14</text></svg>
<p class="fig-note">The three-year figure is the shortest term some lenders sought in recent talks, not a signed deal. Utility figures are minimum contract durations in large-load tariffs, by when the tariff was proposed, and can include the ramp period.</p>
<figcaption>Source: Financial Times via TNW, December 2026; Berkeley Lab, August 2026; CoreWeave; TradingView summary of CoreWeave 8-K</figcaption>
</figure>

## Why does the loan's length matter more than the power price?

Because most of the money is in the servers, and servers are repaid quickly. Research group Epoch AI models a typical 1 gigawatt (GW) AI data centre at $38 billion up front. Servers are $21.2 billion of that. Electricity costs $594 million a year.<sup class="cite"><a href="#fn2">2</a></sup>

Take a loan for 90% of the servers, or $19.1 billion. CoreWeave, a cloud company that rents out AI chips, said its next chip-backed loan would cover more than 90% of the related spending, at an expected yield of 7% to 7.5%.<sup class="cite"><a href="#fn4">4</a></sup> We use 7.5% and equal annual payments:

- **Over five years**, the campus pays about $4.7 billion a year.
- **Over three years**, it pays about $7.3 billion a year.

The difference is $2.6 billion a year, about 4.4 times Epoch's whole electricity bill. Spread over the roughly 7.1 million megawatt-hours (MWh) such a campus uses in a year, it equals about $370 per MWh. Epoch assumes power at 8.34 cents per kilowatt-hour, or $83 per MWh.<sup class="cite"><a href="#fn2">2</a></sup> The power price would have to rise more than fivefold to hurt cash flow as much.

<figure class="fig">
<p class="fig-title">Losing two years of loan term costs more cash each year than a doubling of the power price</p>
<p class="fig-sub">Extra cash needed per year for a 1 GW AI data centre, billion US dollars</p>
<svg viewBox="0 0 700 162" role="img" aria-label="Losing two years of loan term costs more cash each year than a doubling of the power price. Extra cash needed per year for a 1 GW AI data centre, billion US dollars" xmlns="http://www.w3.org/2000/svg"><text x="216" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Loan rate up 1 point</text><rect x="230" y="11.879999999999999" width="16.062595419847327" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="256.0625954198473" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$0.13B</text><text x="216" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Power price doubles</text><rect x="230" y="65.88" width="75.7236641221374" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="315.7236641221374" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$0.59B</text><text x="216" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">Loan cut from 5 to 3 years</text><rect x="230" y="119.88" width="334" height="30.240000000000002" fill="currentColor"/><text x="574" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">$2.62B</text></svg>
<p class="fig-note">Assumes a loan for 90% of $21.2 billion of servers, repaid in equal annual payments at 7.5%. The rate case moves a five-year loan to 8.5%. The power case doubles Epoch&#39;s $594 million energy bill. The shorter loan raises yearly cash, not total cost: total interest falls.</p>
<figcaption>Source: Polygon Digital arithmetic on Epoch AI&#39;s 1 GW cost model, May 2026</figcaption>
</figure>

The interest rate matters far less. The Federal Reserve raised its target range to 4% to 4.25% on December 9.<sup class="cite"><a href="#fn5">5</a></sup> A full percentage point on our five-year loan adds about $126 million a year, a twentieth of the effect of losing two years.

One caution is important. **A shorter loan is a cash problem, not a higher total cost.** Total interest falls, from about $4.5 billion to $2.9 billion in our example, and the campus owns its servers free of debt after year three. A company with plenty of cash might even prefer it. A company that is losing money has to find $2.6 billion more each year, from customers, shareholders or a supplier willing to guarantee the debt.

## What are lenders really pricing?

The years after the customer contract ends. On our five-year loan, about 44% of the principal, or $8.5 billion, is still unpaid after year three. If the customer leaves then, that balance rests on what three-year-old chips can earn. A three-year loan removes the question.

CoreWeave's loans this year show the same concern from another angle.

<figure class="fig">
<p class="fig-title">CoreWeave paid most when the customer contracts ended before the loan did</p>
<p class="fig-sub">Interest margin over SOFR on CoreWeave&#39;s 2026 chip-backed loans, percentage points</p>
<svg viewBox="0 0 700 216" role="img" aria-label="CoreWeave paid most when the customer contracts ended before the loan did. Interest margin over SOFR on CoreWeave&#39;s 2026 chip-backed loans, percentage points" xmlns="http://www.w3.org/2000/svg"><text x="246" y="31.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">March, $8.5B, Meta contract</text><rect x="260" y="11.879999999999999" width="124.36363636363637" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="394.3636363636364" y="31.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">2.25</text><text x="246" y="85.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">May, $3.1B, two customers</text><rect x="260" y="65.88" width="248.72727272727275" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="518.7272727272727" y="85.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">4.50</text><text x="246" y="139.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">August, $2.6B, 3-year contracts</text><rect x="260" y="119.88" width="304" height="30.240000000000002" fill="currentColor"/><text x="574" y="139.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">5.50</text><text x="246" y="193.55" text-anchor="end" font-family="'Manrope Variable', sans-serif" font-size="13" font-weight="600" fill="currentColor">December, $4.3B, Meta contract</text><rect x="260" y="173.88" width="165.8181818181818" height="30.240000000000002" fill="currentColor" fill-opacity="0.32"/><text x="435.8181818181818" y="193.55" font-family="'IBM Plex Mono', monospace" font-size="13" font-weight="500" fill="currentColor">3.00</text></svg>
<p class="fig-note">SOFR is the US overnight benchmark rate. March is the floating tranche; its fixed tranche priced at about 5.9%. Loans differ in size, rating and customer, so the gaps are not the price of contract length alone.</p>
<figcaption>Source: CoreWeave releases, March and May 2026; Blockspace via Yahoo Finance, August 2026; TradingView summary of 8-K, December 2026</figcaption>
</figure>

In March it borrowed $8.5 billion, maturing in March 2032, at 2.25 percentage points over SOFR, the US overnight benchmark rate.<sup class="cite"><a href="#fn6">6</a></sup> That loan was backed by a contract with Meta.<sup class="cite"><a href="#fn7">7</a></sup> In May it paid 4.50 points on a loan of about 5.5 years, tied to two large customers without investment-grade ratings.<sup class="cite"><a href="#fn8">8</a></sup> In August it paid 5.50 points on a loan of about five years, where the customer contracts average about three. That leaves roughly two years in which CoreWeave must renew or find new customers. The May and August loans carried the same ratings.<sup class="cite"><a href="#fn9">9</a></sup>

Then, on December 11, nine days before the FT report, CoreWeave signed a $4.347 billion loan that runs six years, to December 2032, at 3.00 points over SOFR.<sup class="cite"><a href="#fn10">10</a></sup> Rating agency Morningstar DBRS said payments from Meta would support it.<sup class="cite"><a href="#fn11">11</a></sup>

So lenders have not decided that chips are worthless after three years. In August they even lent past the end of the customer contracts, for a higher margin. **Our reading is that a doubtful customer can be handled in two ways: charge more, as CoreWeave's lenders did in May and August, or lend for less time, as some of OpenAI's now want.** The second is much harder on the borrower's cash. A strong customer such as Meta avoids both. We made a related point about buildings in [The tenant spread](/blog/the-tenant-spread), where the tenant sets the interest rate.

## Who is still exposed after year three?

The utility, for one. Berkeley Lab and the Brattle Group reviewed US tariffs written for large electricity users such as data centres. The median minimum contract was five years in tariffs proposed before 2025 and 12 years in those proposed since. Dominion's GS-5 class in Virginia requires 14.<sup class="cite"><a href="#fn3">3</a></sup>

Utilities have good reason. A substation or a gas plant takes decades to pay off, and a longer contract lowers the risk that other customers pay for equipment built for a data centre that left. But consider a campus financed on the terms some lenders reportedly want. It would clear its chip debt in year three, then owe its utility minimum charges for nine more years at the new median. The lender is out while the first chips are still running. The utility depends on someone paying for the next set.

Utilities are not unprotected. Many of these tariffs include exit fees and collateral. Dominion asks for $1.5 million per megawatt (MW) of contracted capacity.<sup class="cite"><a href="#fn3">3</a></sup> We compared that with the Tennessee Valley Authority's cash charge in [The cash megawatt](/blog/the-cash-megawatt). Private power suppliers can be exposed for longer still: some of the contracts in [The gas landlords](/blog/the-gas-landlords) run 20 years.

The chip suppliers are the other party taking on time. Broadcom has agreed to backstop most of the financing for OpenAI's custom chip, the FT reported.<sup class="cite"><a href="#fn1">1</a></sup> Its guarantees on the residual value of customers' hardware stood at $1.5 billion on November 1 and are expected to reach about $50 billion by the end of its fiscal 2027.<sup class="cite"><a href="#fn12">12</a></sup> When lenders will not carry the later years, the seller of the chips does.

For power developers, the practical lesson is to ask a new question. A data centre customer's willingness to pay for electricity says little about risk, because power is a small part of its cost. How its chips are financed, and what happens when that loan ends, says more.

## What would change our view

- **Chip rents hold up.** Silicon Data's rental index for Nvidia's H100, an older chip, was $3.19 an hour on December 21, against $3.10 on November 22.<sup class="cite"><a href="#fn13">13</a></sup> If older chips keep earning like this, lenders asking for three years are being too careful, and terms should lengthen again.
- **The three-year request stays with OpenAI.** If other unrated borrowers still get five years, this is one company's credit problem, and our point about utilities applies only to its campuses.
- **The borrower has the cash.** The largest technology companies fund much of their spending from profits. For them, loan length is a detail, and our comparison does not apply.
- **Utilities get full cover.** If collateral and exit fees grow to match the whole contract, the long exposure we describe is mostly insured.

## What to watch

- **January 1, 2027:** Dominion's GS-5 class takes effect, with 14-year contracts for qualifying new customers.<sup class="cite"><a href="#fn14">14</a></sup>
- **Early 2027:** Anthropic's reported $17 billion loan to buy Nvidia chips, which Reuters said is likely to be finalized in the new year. The length of the loan is the figure to look for.<sup class="cite"><a href="#fn15">15</a></sup>
- **About March 3, 2027:** Broadcom's next earnings report, and whether expected guarantees move above $50 billion.<sup class="cite"><a href="#fn12">12</a></sup>
- **September 30, 2027:** the last day CoreWeave can draw on its December loan, a test of whether the chips and the building arrive on time.<sup class="cite"><a href="#fn10">10</a></sup>

<div class="takeaways">
<h3>The five things to remember</h3>
<ol>
<li><strong>The request.</strong> Some lenders want OpenAI's chip-backed debt repaid in as little as three years, against a typical five.</li>
<li><strong>The cost.</strong> On a 1 GW campus we estimate that adds about $2.6 billion of cash repayments a year, 4.4 times the power bill.</li>
<li><strong>The catch.</strong> It is a timing problem: total interest falls, but the cash is due sooner.</li>
<li><strong>The exception.</strong> CoreWeave borrowed for six years this month, on a loan supported by payments from Meta.</li>
<li><strong>The utility.</strong> New utility tariffs ask for a median of 12 years, so a utility can be exposed long after a three-year chip lender is repaid.</li>
</ol>
</div>

## References

<ol class="refs">
<li id="fn1"><span class="src">The Next Web (citing the Financial Times)</span>: OpenAI's lenders want chip debt repaid in three years, not five, FT says, December 21, 2026. <a href="https://thenextweb.com/news/openai-chip-backed-debt-lenders-shorter-terms-ft" target="_blank" rel="noopener">thenextweb.com</a></li>
<li id="fn2"><span class="src">Epoch AI</span>: Total cost of ownership of a one-gigawatt AI data center, by Amelia Michael and Ben Cottier, May 14, 2026. <a href="https://epoch.ai/data-insights/ai-datacenter-cost-breakdown" target="_blank" rel="noopener">epoch.ai</a></li>
<li id="fn3"><span class="src">Lawrence Berkeley National Laboratory and the Brattle Group</span>: Electricity rate designs for large loads, 2026 update, August 2026. <a href="https://eta-publications.lbl.gov/sites/default/files/2026-08/rate_designs_large_loads_2026.08.10.pdf" target="_blank" rel="noopener">lbl.gov</a></li>
<li id="fn4"><span class="src">Reuters via WTBX</span>: AI debt selloff exposes growing divide in financing its growth, December 1, 2026. <a href="https://wtbx.com/2026/12/01/analysis-ai-debt-selloff-exposes-growing-divide-in-financing-its-growth/" target="_blank" rel="noopener">wtbx.com</a></li>
<li id="fn5"><span class="src">Federal Reserve</span>: FOMC statement, December 9, 2026. <a href="https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm" target="_blank" rel="noopener">federalreserve.gov</a></li>
<li id="fn6"><span class="src">CoreWeave</span>: CoreWeave closes $8.5 billion financing facility, March 2026. <a href="https://investors.coreweave.com/news/news-details/2026/CoreWeave-Closes-Landmark-8-5-Billion-Financing-Facility-Achieving-First-Investment-Grade-Rated-GPU-backed-Financing/default.aspx" target="_blank" rel="noopener">investors.coreweave.com</a></li>
<li id="fn7"><span class="src">Yahoo Finance</span>: CoreWeave closes $8.5 billion GPU loan backed by Meta, March 2026. <a href="https://finance.yahoo.com/markets/stocks/articles/coreweave-closes-8-5-billion-155028785.html" target="_blank" rel="noopener">finance.yahoo.com</a></li>
<li id="fn8"><span class="src">CoreWeave</span>: CoreWeave closes $3.1 billion loan facility, May 18, 2026. <a href="https://investors.coreweave.com/news/news-details/2026/CoreWeave-Closes-3-1-Billion-Loan-Facility-Expanding-Access-to-Public-Markets-for-GPU-Backed-Financing/default.aspx" target="_blank" rel="noopener">investors.coreweave.com</a></li>
<li id="fn9"><span class="src">Blockspace via Yahoo Finance</span>: CoreWeave closes $2.6 billion GPU-backed loan, August 11, 2026. <a href="https://finance.yahoo.com/technology/ai/articles/coreweave-closes-2-6-billion-132706704.html" target="_blank" rel="noopener">finance.yahoo.com</a></li>
<li id="fn10"><span class="src">TradingView (automated summary of CoreWeave's 8-K of December 14, 2026)</span>: CoreWeave secures $4.347 billion delayed-draw loan facility. <a href="https://www.tradingview.com/news/tradingview:51ba1c7b4306f:0-coreweave-secures-4-347-billion-delayed-draw-loan-facility-for-customer-contract/" target="_blank" rel="noopener">tradingview.com</a></li>
<li id="fn11"><span class="src">AI Founders and Builders Lounge (citing Investing.com and Morningstar DBRS)</span>: CoreWeave prices $4.3B GPU-backed term loan at SOFR plus 3%, December 2026. <a href="https://ai.lounge.ai/deals/coreweave-prices-4-3b-gpu-backed-term-loan-at-sofr-plus-3" target="_blank" rel="noopener">ai.lounge.ai</a></li>
<li id="fn12"><span class="src">24/7 Wall St. via Yahoo Finance</span>: Why Broadcom is stepping in as lenders tighten the leash on OpenAI, December 21, 2026. <a href="https://finance.yahoo.com/markets/stocks/articles/why-broadcom-stepping-lenders-tighten-121829652.html" target="_blank" rel="noopener">finance.yahoo.com</a></li>
<li id="fn13"><span class="src">Silicon Data</span>: H100 rental price index (SDH100RT), read December 22, 2026. <a href="https://www.silicondata.com/products/silicon-index/h100" target="_blank" rel="noopener">silicondata.com</a></li>
<li id="fn14"><span class="src">Environment+Energy Leader</span>: Data center large-load tariffs explained, 2026. <a href="https://www.environmentenergyleader.com/articles/45646-data-center-large-load-tariffs-explained" target="_blank" rel="noopener">environmentenergyleader.com</a></li>
<li id="fn15"><span class="src">AIStockWire (citing Bloomberg and Reuters)</span>: Anthropic is reportedly in talks to borrow $17 billion to buy Nvidia chips, December 16, 2026. <a href="https://aistockwire.com/blog/anthropic-ant-17-billion-debt-nvidia-nvda-chips-financing-platform-december-2026" target="_blank" rel="noopener">aistockwire.com</a></li>
</ol>

<p class="disclaimer"><strong>Disclaimer.</strong> This note is research and commentary, not investment advice. The loan payments, unpaid balance, interest totals, cost per MWh and comparison with the power bill are Polygon Digital's own arithmetic. They assume a loan for 90% of Epoch AI's server cost, a 7.5% rate and equal annual payments; real chip loans have their own schedules, and we have not seen OpenAI's. Epoch's model describes a campus owned by a large US technology company, using Nvidia GB200 servers and grid power; newer hardware costs more. The FT report and CoreWeave's December loan terms reach us through secondary summaries that we could open, not the originals.</p>
