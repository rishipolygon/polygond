---
title: The calendar-month average
industry: oil-gas
order: 21
track: core
summary: How Canadian crude is priced off the average of a month of WTI settlements, which contract counts on which day, and how to project the month before it ends.
resources: cme-wti, eia-wpsr
intel: cme
---

Most Western Canadian crude is not sold at one day's price. It is sold at the average of WTI over a whole calendar month, plus or minus a differential. That average is the calendar-month average, or CMA.

## What gets averaged

Every trading day in the month counts once. On each day the price is the NYMEX WTI settlement for the prompt contract: the nearest delivery month still trading.

That contract changes partway through the month. WTI for a given delivery month stops trading three business days before the 25th of the month before delivery. In December, the January contract prices every trading day up to its last trading day, around December 21. From the next day, the February contract takes over.

So a December CMA is a blend: so many days of January, the rest on February. The split matters when the curve is steep. In a backwardated market the second contract is cheaper, so the days after the roll pull the average down.

## How a barrel gets its price

A typical Canadian heavy sale prices like this:

> price = WTI CMA for the delivery month + WCS differential

The differential is agreed during the monthly trade cycle, before the month starts. The CMA is not known until the last settlement of the month. A seller who fixes the differential still carries the flat price risk of WTI over the whole month.

Prices are in US dollars per barrel. Many Canadian contracts then convert to Canadian dollars at a monthly average exchange rate, and to cubic metres at 6.2898 barrels per cubic metre.

## Projecting the month

Partway through a month, the average has two parts:

- **Settled days.** Their prices are known and fixed.
- **Days to come.** Their prices are not known yet. The best market estimate is the futures price for the contract that will price each of those days.

Projected CMA = (sum of settled prices + sum of expected prices for the days left) ÷ trading days in the month.

Early in the month the projection moves almost one for one with the front contract. Late in the month most days are locked, so a dollar move in WTI moves the projected average only a few cents.

## Forward months and strips

The same rule prices any future month: a trading-day weighted blend of its two prompt contracts. Average several months and you get a strip, such as the balance of the year, a quarter or a calendar year. A strip is the single price a producer or buyer can lock in for that block of months with a swap.

## What to watch

- The roll date in the month, and how many days sit on each contract.
- The spread between the two prompt contracts: it sets how much the roll moves the average.
- How many days are already settled: the fewer left, the less the average can move.
