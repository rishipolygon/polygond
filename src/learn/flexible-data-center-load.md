---
title: Flexible data center load
industry: ai
order: 20
track: deeper
summary: How data centers can cut or shift their power use to help the grid, why training is easier to flex than inference, and how that can speed connection.
resources: ercot, lbnl-queues, ferc
---

Data centers have traditionally been treated as loads that must be served at full power every hour of the year. A growing idea is that AI sites could instead turn down at the grid's tightest moments. If that works, it could let more of them connect sooner without waiting for new power plants and lines.

## Why flexibility helps the grid

Grids are built to meet the highest demand of the year, but those peaks last only a small number of hours (see [Resource adequacy](/desk/resource-adequacy)). A data center that agrees to reduce its draw during those hours adds far less strain than one that runs flat out regardless. The grid can then serve it with existing capacity for most of the year.

## Ways to flex

- **Curtailment:** pausing or slowing work when the grid operator asks.
- **Shifting in time:** moving work to hours when power is plentiful, such as overnight or when wind and solar output is high.
- **Shifting in place:** moving work to another data center in a different region.
- **Switching to on-site power:** running batteries or generators for a few hours instead of drawing from the grid (see [Behind-the-meter power](/desk/behind-the-meter-power)).

## Training vs inference

The two AI jobs (see [Training vs inference](/desk/training-vs-inference)) differ in how easily they flex.

- **Training** runs for weeks and nobody waits on each step in real time. It saves progress at checkpoints, so it can be slowed or paused and resumed.- **Inference** answers live user requests. Users notice delays, so it is harder to cut, though it can sometimes be routed to other sites.

Flexing is not free. A paused training run leaves expensive chips idle, so operators will only do it if the reward, or faster grid access, is worth it.

## Faster interconnection

The biggest prize is speed. In some regions, utilities and grid operators are exploring arrangements where a large load can connect before all grid upgrades are finished, on the condition that it curtails when needed. This is sometimes called "non-firm" or "conditional" service. Texas has rules that let the grid operator, ERCOT, require large loads to reduce use in emergencies, and other regions are studying similar ideas (see [Interconnection queues](/desk/interconnection-queues) and [Large load tariffs](/desk/large-load-tariffs)).

How much flexibility AI sites will offer in practice is still debated, and few large sites have been tested under real grid stress.

## What to watch

- Utility tariffs that offer faster connection in exchange for curtailment.
- Pilot programs where AI operators commit to flexing during grid emergencies.
- Grid operator reports on how large loads actually behaved during tight hours.
