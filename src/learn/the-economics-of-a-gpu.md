---
title: The economics of a GPU
industry: ai
order: 18
track: deeper
summary: Buying vs renting AI chips, why utilization drives returns, the debate over how long GPUs stay useful, and what rental prices signal.
resources: epoch, edgar, investor-edgar
---

An AI chip is one of the most expensive pieces of equipment a company can buy, and its value falls as newer models arrive. How quickly it pays for itself, and how long it stays useful, are central questions for anyone judging the AI build-out.

## Buy or rent

Companies get access to GPUs in two main ways:

- **Buy:** purchase chips and servers, place them in an owned or leased data center and run them. This is a large upfront capital cost (see [Capex vs opex](/desk/capex-vs-opex)), but can be cheaper over time if the chips are kept busy.
- **Rent:** pay a cloud provider or neocloud by the hour or on a contract (see [Hyperscalers, colocation and neoclouds](/desk/hyperscalers-colocation-and-neoclouds)). This avoids the upfront cost and the risk of owning hardware that becomes outdated, but costs more per hour.

Many AI labs mix the two: long-term contracts for a base of capacity, and shorter rentals for peaks.

## Utilization drives everything

A GPU earns money only when it is working. An idle chip still costs depreciation, power, cooling and financing. So the return on a GPU depends heavily on **utilization**: the share of time it is rented out or doing useful work. Owners with long contracts from creditworthy customers have more predictable utilization than those renting by the hour.

## How long is a GPU useful?

For accounting, companies spread a GPU's cost over its assumed **useful life** as depreciation. A longer assumed life means a smaller yearly expense and higher reported profit. Many large cloud companies have chosen relatively long lives for their servers.

Whether those lives fit AI chips is **contested**:

- **Shorter view:** new chip generations arrive quickly and are much more efficient, so older chips lose rental value fast and may be uneconomic to run before they are fully depreciated.
- **Longer view:** older chips can move to less demanding work such as inference, and remain in demand when newer chips are scarce.

The answer matters a lot for reported earnings and for lenders who accept GPUs as collateral.

## Rental prices as a signal

Hourly GPU rental prices are a useful market signal. Rising or steady prices suggest demand is keeping up with supply. Falling prices for an older chip generation show how fast its value is fading, and broad declines can hint at oversupply. Rental prices vary by contract length, chip model and provider, so comparisons need care.

## What to watch

- Depreciation policy changes in cloud company filings.
- Rental prices for older chip generations after a new one launches.
- Utilization and contract backlog disclosures from neoclouds.
