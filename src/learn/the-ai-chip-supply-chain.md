---
title: The AI chip supply chain
industry: ai
order: 14
track: core
summary: How an AI chip goes from design to data center, why a few factories and memory makers matter so much, and what export controls do.
resources: epoch, iea-energy-ai, edgar
---

An AI chip passes through many specialist companies in several countries before it reaches a data center. A shortage at any step can limit how many chips get built, which in turn limits how much power new AI campuses will need.

## Design vs fabrication

Most well-known chip companies, including Nvidia and AMD, are **fabless**: they design chips but do not manufacture them. Large cloud companies that build custom chips work the same way, often with design partners.

Manufacturing happens at a **foundry**, a factory (or "fab") that makes chips for other companies. Cutting-edge AI chips need the most advanced manufacturing processes, and only a very small number of foundries can produce them at scale. TSMC, based in Taiwan, is the leading example. Building a new advanced fab takes years and enormous investment.

The foundries in turn depend on specialist suppliers. ASML in the Netherlands, for example, makes the advanced lithography machines used to print the smallest chip features.

## High-bandwidth memory

AI chips need to read data extremely fast. They use **high-bandwidth memory (HBM)**: stacks of memory chips placed right beside the processor. Only a few companies make HBM, including SK Hynix, Samsung and Micron, and it is harder to produce than ordinary memory. HBM supply has at times been as tight as supply of the chips themselves.

## Advanced packaging

A modern AI accelerator is not one piece of silicon. It is several chips (the processor and its HBM stacks) mounted together on a shared base so they can communicate quickly. This step is called **advanced packaging**. TSMC's CoWoS process is a well-known example. Packaging capacity has been a notable bottleneck because it was built for a much smaller market.

## From chip to rack

Finished accelerators go to server makers, who build them into boards and racks with networking, power supplies and cooling. Those racks then need a data center with enough power, which brings the chain back to the grid.

## Export controls

Because advanced chips matter for both the economy and national security, governments restrict who can buy them. **Export controls** are rules that require a license to ship certain chips, chipmaking tools or technology to particular countries or companies. The United States has used them to limit access to its most advanced AI chips and tools, and other countries have adopted related rules. The details change often and are politically contested. They shape where large AI clusters can be built.

## What to watch

- Foundry and packaging capacity expansion plans, disclosed in company results.
- HBM supply commentary from memory makers.
- Changes to export control rules and the licensing terms attached to them.
