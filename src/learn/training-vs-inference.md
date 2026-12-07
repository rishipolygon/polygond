---
title: Training vs inference
industry: ai
order: 2
track: start
summary: The two jobs AI chips do, and why they lead to different buildings, locations and power needs.
resources: epoch, iea-energy-ai
---

AI models do two different jobs, and the difference shapes where data centers get built and how they use power.

## Training: building the model

Training is the process of showing a model huge amounts of data and adjusting it until it performs well. It needs many chips working together on one problem, tightly connected, often for weeks at a time.

That has three consequences:

- **Scale in one place.** The chips need fast links between them, so training clusters are concentrated on one campus rather than spread out.
- **Location is flexible.** Nobody waits on a training run in real time, so it can sit wherever power and land are available, even far from users.
- **Power is large and steady,** with swings when a run starts, stops or checkpoints.

## Inference: using the model

Inference is what happens every time someone sends a question or a request to a trained model. Each request is small, but there are many of them, and they grow with every new user and product.

- **Closer to users.** Response time matters, so inference tends to sit nearer to population centers and existing network hubs.
- **Spread out.** It can run across many smaller sites rather than one giant one.
- **Grows with adoption,** not with research budgets.

## Why the split matters for energy

If most future demand comes from training, the story is about a few giant campuses that go wherever power is. If it comes from inference, demand looks more like a steady build-out across many regions and grids. Most forecasts expect both, and the mix is one of the biggest open questions in power planning.

## What to watch

- Company disclosures that separate spending on training from serving customers.
- Whether new campuses are announced in remote, power-rich areas or near large cities.
- Efficiency gains that cut the cost of each answer, and whether usage grows faster than they do.
