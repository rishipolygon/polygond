---
title: How AI models are built
industry: ai
order: 8
track: start
summary: Data, parameters, training and fine-tuning explained in plain words, and why each step needs so much computing power.
resources: epoch, iea-energy-ai
---

Headlines about AI often mention "parameters", "training runs" and "fine-tuning" without explaining them. These steps are where most of the demand for chips and power comes from, so a basic picture of them makes the infrastructure story much easier to follow.

## Start with data

A language model learns from text: books, websites, code, articles and more. Image and video models learn from pictures and footage. Before training, this data is collected, filtered to remove junk and duplicates, and cut into small pieces called **tokens**. A token is roughly a word or part of a word. The model never sees whole documents, only long streams of tokens.

## Parameters: the model's settings

A model is a huge collection of numbers called **parameters** (or weights). At the start they are random. Each parameter is like a tiny dial, and together they decide what the model outputs for any input. Bigger models have more dials, which lets them capture more patterns but makes them more expensive to train and run.

## Training: adjusting the dials

Training is a loop repeated an enormous number of times:

1. Show the model a chunk of tokens and ask it to predict the next one.
2. Compare its guess with the real answer and measure the error.
3. Nudge every parameter slightly in the direction that would have reduced that error.

Each pass is simple arithmetic, but it is done across every parameter and every token. That is why training needs thousands of accelerator chips working together, often for weeks. The first, largest stage is called **pre-training**, and it produces a general model that is good at predicting text but not yet good at following instructions.

## Fine-tuning: shaping the behavior

After pre-training, developers refine the model on smaller, carefully chosen data. This **fine-tuning** teaches it to answer questions, follow instructions, refuse harmful requests or specialize in a field such as law or medicine. One common method uses human ratings of the model's answers to steer it toward better ones. Fine-tuning needs far less computing than pre-training, though developers are spending more on these later stages than they used to.

## Then it goes to work

Once built, the model is put into service answering requests, which is called inference. The difference between the two jobs, and why it matters for where data centers go, is covered in [Training vs inference](/desk/training-vs-inference).

## What to watch

- How much computing power developers say each new model needed, and whether that keeps rising.
- Whether gains come from bigger models or from better data and training methods.
- The growing share of effort spent after pre-training, including on reasoning models that "think" longer per answer.
