---
title: How a data center uses power
industry: ai
order: 1
track: start
summary: Where the electricity goes inside a data center, what PUE measures and why grid planners treat these sites differently.
resources: iea-energy-ai, lbnl-data-centers, uptime
---

A data center is a building that turns electricity into computation and heat. Almost every question about AI infrastructure eventually becomes a question about that electricity: how much, where, and how reliably.

## Two kinds of load

The power coming into a site splits into two parts.

- **IT load** is the servers, storage and network gear. For an AI site this is mostly accelerator chips (GPUs and similar), which draw far more power per rack than ordinary servers.
- **Facility load** is everything that keeps the IT running: cooling, power conversion losses, lighting and backup systems.

## What PUE means

Power usage effectiveness (PUE) is the ratio of the two:

> PUE = total facility energy ÷ IT equipment energy

A PUE of exactly 1 would mean every unit of electricity reaches the chips. Real sites sit above 1, and the gap is mostly cooling. A lower PUE is better, but it says nothing about whether the computing itself is useful or efficient.

## Why cooling is changing

Denser AI racks put out more heat than air can carry away cheaply. That is pushing new sites toward liquid cooling, where coolant runs to plates on the chips or the servers sit in fluid. It changes the building design, the water question and how much power the cooling plant needs.

## Why the grid cares

Most customers use power in peaks and troughs. A large data center can run close to flat, all day, all year. That is attractive for a utility selling energy, but it also means the site needs firm capacity available at the hour the grid is tightest, which is where most of the planning fights start.

## What to watch

- How operators report PUE and whether they publish it at all.
- Whether new campuses are designed for liquid cooling from day one.
- Utility filings that describe large load requests and who pays for the grid upgrades they need.
