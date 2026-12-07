---
title: Uptime and backup power
industry: ai
order: 13
track: core
summary: How data centers stay running through failures and outages: redundancy, tier ratings, UPS batteries, generators and what "N+1" means.
resources: uptime, nerc
---

Data centers promise customers that their systems will almost never go down. Keeping that promise means building extra equipment that sits idle most of the time, which adds cost and space.

## Redundancy and "N"

Engineers describe redundancy with a simple shorthand. **N** is the amount of equipment needed to run the full load, such as the number of cooling units or power feeds.

- **N:** exactly enough. If one part fails, the load is at risk.
- **N+1:** one spare unit beyond what is needed. Any single unit can fail or be serviced without an outage.
- **2N:** a full duplicate of everything, often as two separate systems (an "A side" and a "B side"). Either one can carry the whole load alone.

More redundancy means higher reliability, but also more equipment paid for and often left unused.

## Tier ratings

The Uptime Institute's **Tier** system is a widely used way to describe a facility's design, from Tier I to Tier IV:

- **Tier I:** basic capacity with no redundancy.
- **Tier II:** some redundant components.
- **Tier III:** "concurrently maintainable," meaning any part can be taken offline for maintenance without stopping the IT load.
- **Tier IV:** "fault tolerant," able to survive an unexpected failure of any single component without affecting operations.

A tier describes design, not how well the site is actually run.

## The backup power chain

When grid power fails, a data center relies on layers of backup:

1. **Uninterruptible power supply (UPS):** batteries, or sometimes spinning flywheels, that take over instantly. They bridge only a short gap, typically until generators start.
2. **Generators:** usually diesel engines that start automatically and run the site through longer outages. Fuel is stored on site, with contracts for refills.
3. **Transfer switches:** equipment that moves the load between grid, UPS and generators without a break.
## Is AI different?

Training workloads can sometimes tolerate an interruption: the job saves its progress at regular checkpoints and can restart. That has led some builders to question whether every AI hall needs full redundancy, which could cut cost and speed construction. Inference serving live users usually still needs high availability. This is an evolving and debated area.

Large AI sites also matter to the grid. If many of them switch to backup power at once during a disturbance, the sudden loss of load can itself stress the system, a concern raised by NERC (the North American Electric Reliability Corporation).

## What to watch

- New campus designs that offer reduced redundancy for training halls.
- Air permit applications for large generator fleets.
- Grid reliability reports on data centers dropping off during disturbances.
