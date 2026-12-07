---
title: Inside an AI cluster: networking
industry: ai
order: 10
track: core
summary: Why AI chips must talk to each other constantly, how scale-up and scale-out networks differ, and why that pulls chips into one building.
resources: epoch, uptime
---

A single AI chip cannot train a large model on its own. Thousands of them must work as one machine, swapping results constantly. The network that links them is one of the most important, and least visible, parts of an AI data center.

## Why the chips must talk

During training, the model and the data are split across many chips. After each step, every chip has a partial result that the others need before they can continue. If the network is slow, the chips sit idle waiting for data. Expensive hardware doing nothing is the costliest problem in AI computing, so builders spend heavily to keep communication fast.

Two qualities matter:

- **Bandwidth:** how much data can move per second.
- **Latency:** how long a single message takes to arrive.

## Scale-up: chips acting as one

**Scale-up** networking links a small group of accelerators, typically within one server or one rack, so tightly that they can share memory almost as if they were a single giant chip. Nvidia's NVLink is a well-known example. These links are extremely fast but work only over short distances, often using copper cables.

This is one reason modern AI racks are so dense. Packing more chips into one rack lets more of them share the fastest links, which in turn pushes up power and cooling needs per rack (see [Air vs liquid cooling](/desk/air-vs-liquid-cooling)).

## Scale-out: racks into a cluster

**Scale-out** networking connects many racks into one cluster. It uses network switches and optical fiber, with technologies such as InfiniBand or high-performance Ethernet. It is slower than scale-up, but it can stretch across a whole building or campus.

Inside the building, the network is arranged in layers of switches so that any chip can reach any other in a small number of hops. The cables, optical transceivers (devices that turn electrical signals into light) and switches add real cost and power draw.

## Why it forces chips into one place

Signals travel at a fixed speed, and every extra distance and hop adds delay. For training, which needs constant, heavy exchange between chips, that pushes builders to put as many chips as possible on one campus. It is a key reason training sites are so large (see [Training vs inference](/desk/training-vs-inference)).

Developers are working on training across several sites linked by long-distance fiber, but this is harder and still being proven. Inference needs far less chip-to-chip traffic, so it can spread out.

## What to watch

- Announcements of training runs spread across more than one data center.
- The shift from copper to optical links inside racks as speeds rise.
- Competition between InfiniBand and Ethernet for AI clusters.
