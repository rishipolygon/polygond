---
title: NPV and IRR
industry: finance
order: 10
track: start
summary: The time value of money, how net present value and internal rate of return are calculated, and how an energy project clears its hurdle.
resources: fred, lazard-lcoe
---

Every serious energy project, from a gas well to a data center campus, is approved on the same basic test: do the future cash flows justify the money spent today? Net present value and internal rate of return are the two tools used to answer that.

## The time value of money

A dollar today is worth more than a dollar next year, because today's dollar can be invested and because the future is uncertain. To compare cash flows across time, each one is discounted back to today using a discount rate (see [Interest rates and energy](/desk/interest-rates-and-energy)).

## Net present value (NPV)

NPV adds up all of a project's cash flows, each discounted to today, including the up-front investment as a negative number.

> NPV = sum over each year t of [ cash flow in year t ÷ (1 + r) ^ t ]

Here r is the discount rate and year zero is the initial spend. If NPV is positive, the project is expected to create value above the required return. If negative, it destroys value at that rate.

## Internal rate of return (IRR)

IRR is the discount rate that makes NPV exactly zero: the yearly return the project earns. A single percentage is easy to compare across projects.

IRR has known flaws. It ignores project size, so a small project with a high IRR can create less total value than a large one with a lower IRR. It can also mislead when cash flows switch between positive and negative more than once, as with a well that needs a costly workover midway.

## The hurdle rate

Companies set a hurdle rate: the minimum return a project must clear. It usually starts from the cost of capital (the blended cost of the company's debt and equity) plus a margin for project risk. A frontier exploration well carries a higher hurdle than a contracted pipeline expansion, because its cash flows are less certain.

## How a project gets approved

1. Engineers estimate costs, timing and output.
2. Finance builds a cash flow model using price assumptions.
3. The model is run at the hurdle rate to get NPV, and solved for IRR.
4. Sensitivities test what happens if prices, costs or delays move against the plan.
5. Management approves, often called the final investment decision (FID).

The price assumptions in step 2 often matter most.

## What to watch

- The planning price assumptions a company uses for new projects.
- Final investment decisions, and the reasons given for delays.
- Changes in a company's stated hurdle rate or return targets.
