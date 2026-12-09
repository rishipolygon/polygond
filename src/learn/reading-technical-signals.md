---
title: Reading technical signals
industry: finance
order: 25
track: deeper
summary: What moving averages, RSI and MACD measure, how to test a trading rule on past prices, and why a signal describes the past rather than predicting the future.
resources: fred
intel: technicals
---

Technical analysis looks only at prices: where a market has traded and how fast it moved. It ignores supply, demand and fundamentals. Used with care, it is a quick way to describe trend and momentum.

## Moving averages

A moving average is the average close over the last so many days, recalculated each day.

- **50-day and 200-day** averages are the most watched.
- A price above its 200-day average is usually called an uptrend; below it, a downtrend.
- When the 50-day crosses above the 200-day, traders call it a golden cross. The reverse is a death cross.

Moving averages lag. They confirm a trend after it has started.

## RSI

The relative strength index compares the size of recent up days with recent down days, on a scale of 0 to 100, usually over 14 days.

- Above 70 is called overbought: the market has risen fast.
- Below 30 is called oversold.

In a strong trend RSI can stay above 70 or below 30 for weeks. It measures speed, not value.

## MACD

MACD is the gap between a fast and a slow moving average of price, usually 12 and 26 days. A signal line, a 9-day average of MACD, sits beside it. MACD crossing above its signal line suggests momentum is turning up; crossing below, turning down.

## Testing a rule

A signal is only worth watching if it has worked. A backtest applies a rule to past prices: buy when it says buy, sell when it says sell, and count the result. Check:

- **How many trades.** A rule that fired five times proves little.
- **Hit rate and average gain.** A rule can win most trades and still lose money if the losses are large.
- **Against holding.** Did the rule beat simply holding the market over the same period?

## Limits

- Past prices do not set future ones. A rule that worked can stop working.
- Commodity futures roll from contract to contract. A continuous front-month chart has jumps at each roll that are not real price moves.
- Fundamentals win in the end: a supply shock overrides any chart.

## What to watch

- Agreement between signals: trend, momentum and range pointing the same way.
- Signals on spreads, not just outright prices.
