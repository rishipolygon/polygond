---
title: What a GPU is
industry: ai
order: 7
track: start
summary: What GPUs and other AI accelerators are, why AI runs on them instead of ordinary processors, and how custom chips like TPUs fit in.
resources: epoch, iea-energy-ai
---

Almost every AI data center is built around one kind of component: the accelerator chip. Knowing what these chips do, and why they are different from the processor in a laptop, explains why they are so scarce, so costly and so hungry for power.

## A different kind of processor

A central processing unit (CPU) is a generalist. It has a small number of powerful cores that work through many different tasks, switching quickly between them.

A graphics processing unit (GPU) takes the opposite approach. It has thousands of simpler cores that all do the same kind of arithmetic at the same time. GPUs were first built to draw video game graphics, where millions of pixels each need a similar calculation at once.

## Why AI suits parallel math

An AI model is, at its core, a very large set of numbers. Training and running it means multiplying and adding huge grids of those numbers (called matrices) over and over. Each multiplication is simple, and most of them do not depend on each other, so they can run side by side.

That is exactly what a GPU is designed for: the work is split across thousands of cores and finished far faster. Modern AI chips add special circuits for matrix math and very fast memory placed right beside the processor, because feeding data in quickly matters as much as calculating.

## Accelerators beyond the GPU

"Accelerator" is the broader term for any chip built to speed up a specific kind of work. In AI, the main types are:

- **GPUs,** general enough to run many kinds of AI models and other scientific work.
- **Custom chips,** such as Google's tensor processing units (TPUs) and similar designs from other large cloud companies. These are application-specific integrated circuits (ASICs): chips designed for one job. They can be more efficient for that job but are less flexible.
- **Specialist inference chips** from newer companies, tuned for answering requests quickly and cheaply rather than for training.

CPUs still sit in every AI server, managing the accelerators and handling everything else.

## Why it matters for power

Accelerators pack a lot of computation into a small space, so each chip draws a lot of power and gives off a lot of heat. A rack full of them needs far more electricity and cooling than a rack of ordinary servers. That is the root of the power story covered in [How a data center uses power](/desk/how-a-data-center-uses-power).

## What to watch

- Whether large cloud companies shift more work from GPUs to their own custom chips.
- The power each new chip generation draws, as stated in product announcements.
- How software support (the tools developers use) shapes which chips buyers choose.
