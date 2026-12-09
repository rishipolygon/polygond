---
title: Prediction markets and implied odds
industry: finance
order: 24
track: deeper
summary: How event contracts on Kalshi and Polymarket turn trading into probabilities, and how a ladder of price contracts gives a market-implied price.
resources: fred
intel: odds
---

A prediction market lists contracts that pay a fixed amount if an event happens and nothing if it does not. The price of the contract is the market's estimate of the odds.

## Price as probability

A contract pays $1 if the event happens. If it trades at 30 cents, buyers are paying 30 cents for a $1 payout, so the market prices a 30% chance. Fees and thin trading can shift this, but as a rule of thumb the price is the probability.

## Ladders

For prices, such as where WTI will settle on Friday, the venue lists a ladder of contracts: above $75, above $77.50, above $80 and so on. Each rung's price is the market's chance of the price finishing above that level.

Read down the ladder and the odds fall as the strike rises. The strike where the odds cross 50% is the median: the market's central estimate of the price. The strikes where the odds cross 75% and 25% bound the range the market sees as likely.

## Where they help

- **Policy decisions.** Odds of a central bank move, before and after each data release.
- **Data releases.** Odds on inflation, jobs or GDP figures.
- **A cross-check on futures.** An oil ladder's median should sit close to the futures price for the same date. A gap points to thin trading or a stale quote.

## Limits

- **Liquidity.** Many contracts trade little. A single order can move the odds.
- **Rules.** Each contract settles on a stated source and time. Read them: a contract on a weekly settlement is not the same as one on the monthly average.
- **Who trades.** The odds are what traders on that venue pay, not a forecast from a model or an expert.

## What to watch

- How the odds move after each data release.
- Contracts with real volume behind them.
- Differences between venues on the same event.
