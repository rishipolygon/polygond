---
title: Measuring AI compute
industry: ai
order: 15
track: core
summary: What FLOPs, tokens and utilization measure, and why the AI industry now describes its ambitions in gigawatts of power.
resources: epoch, iea-energy-ai
---

AI companies describe their work in units that can seem unrelated: operations, tokens, chips, megawatts. Each one measures something different, and knowing which is which helps you compare announcements that would otherwise be impossible to line up.

## FLOPs: the raw work

A **floating-point operation** is a single arithmetic step, such as multiplying two numbers with decimals. Two related terms are easy to mix up:

- **FLOP** (or FLOPs, plural) counts total operations. The compute used to train a model is often given as a total FLOP count.
- **FLOP/s** (often written FLOPS) is a rate: operations per second. It describes how fast a chip or cluster is.

Chip makers quote peak FLOP/s, but that figure depends on the number format used. Lower-precision numbers (fewer digits) let a chip do more operations per second, so always check which precision is being quoted.

## Tokens: the output

For language models, a **token** is a small chunk of text, roughly a word or part of one. Tokens measure work in two ways:

- **Training tokens:** how much data a model learned from.
- **Inference tokens:** how much text a model reads and writes for users.

Token counts are a common way to measure AI usage and to price it, since many services charge per token.

## Utilization: how much is real

A cluster's peak speed is rarely reached. **Utilization** measures how much of the theoretical capacity is actually doing useful work. A common version during training is model FLOP utilization (MFU):

> MFU = useful model FLOP/s achieved ÷ theoretical peak FLOP/s of the hardware

Time spent waiting on the network, on memory or on restarts after failures all lowers it. Two clusters with the same chips can deliver very different results.

## Why gigawatts became the unit

Chips change every generation, and their FLOP ratings are hard to compare. Power is a constant constraint. A gigawatt (GW) is a thousand megawatts, and a data center's power connection caps how many chips it can ever run, whatever they are.

So companies now describe planned campuses, and even total ambitions, in gigawatts. It is a shorthand that captures chips, cooling and building in one number, and it ties AI plans directly to the grid. The catch is that a gigawatt is a measure of capacity, not of useful computing (see [Energy vs capacity](/desk/energy-vs-capacity)). How much AI work a gigawatt delivers depends on chip efficiency and utilization, which keep changing.

## What to watch

- Whether announcements give power in total facility load or IT load only.
- Training compute estimates for new models from independent trackers.
- Token volumes reported by AI providers as a sign of real usage.
