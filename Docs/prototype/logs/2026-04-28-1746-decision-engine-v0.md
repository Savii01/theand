# Decision Engine v0 — Prototype Probability Engine

## Timestamp
2026-04-28T17:46:33+01:00

## Model Used
Claude Opus 4.6 (Thinking)

## Objective
Build the foundational deterministic probability engine for Theand — a synthetic Nigerian consumer decision simulation system using Bayesian-inspired updating and Monte Carlo simulation.

## Context
First task in the prototype phase. No previous task logs exist. Project was at initialization state.

## What Was Implemented

A single standalone TypeScript file (`prototype/probabilityEngine.ts`) containing:

### Core Probability Engine
- Base prior definition (0.18) with documented rationale for Nigerian market context
- Five weighted factors: price (0.20), trust (0.30), clarity (0.15), audienceFit (0.25), urgency (0.10)
- Likelihood multipliers for each factor at low/medium/high levels
- Additive Bayesian-inspired probability calculation with [0, 1] clamping
- Two interaction effects: Price × Trust and Audience Fit × Clarity

### Buyer Perception Layer
- `BuyerProfile` type with five perception traits: priceSensitivity, trustSkepticism, clarityExpectation, needFit, urgencyState
- `resolvePerceivedProductFactors()` — blends product traits with buyer perception using weighted numeric model
- Inverse blending for skepticism and expectation traits (high skepticism reduces perceived trust)
- Nigerian-context weighted distributions for buyer generation (non-uniform)

### Monte Carlo Simulation
- `simulateMarket()` generates synthetic buyers, resolves perception, calculates probability, simulates purchase
- Product input meaningfully drives simulation outcomes through the perception resolution layer

### Strategic Advisory
- `generateStrategicRecommendation()` — threshold-based business recommendations (5 tiers from "Do not launch" to "Strong launch candidate")
- `analyzeSensitivity()` — tests each factor improvement by one level, returns ranked improvement opportunities

### Console Test Output
Three test scenarios with full output: single buyer probability, market simulation, strategic recommendation, and sensitivity analysis.

## Files Created
- `prototype/probabilityEngine.ts`

## Files Modified
None

## Key Decisions

1. **Additive adjustment model** — Chose additive (not multiplicative) factor combination to prevent extreme probability collapse when multiple negative factors combine.

2. **Perception resolution layer** — Product traits are the anchor; buyer traits modulate perception. Blend weights vary per factor (e.g., price: 70% product / 30% buyer; urgency: 30% product / 70% buyer).

3. **Inverted traits** — Trust skepticism and clarity expectation are inverted before blending, so high skepticism reduces perceived trust and high expectation raises the bar for clarity.

4. **Interaction effects** — Two non-linear interactions: Price×Trust (premium brand acceptance or rejection) and AudienceFit×Clarity (conversion synergy or compounded confusion).

5. **Revised Monte Carlo** — Initial implementation had a conceptual flaw where product input was ignored in simulation (buyer factors fully replaced product factors). Revised to use perception resolution, making product input the primary driver of simulation outcomes.

## Known Limitations
- Buyer factors are independently sampled (no correlation between buyer traits)
- Sensitivity analysis has stochastic variance due to random buyer generation
- No seeded randomness — results vary slightly between runs
- Blend weights and thresholds are estimated, not empirically calibrated
- No persistence or export of simulation results

## Validation Summary

Three scenarios produced clearly differentiated results:

| Scenario | Single Buyer | Simulation | Recommendation |
|---|---|---|---|
| Cheap + High Trust | 50.00% | ~40% | Ready for controlled launch |
| Expensive + Low Trust | 0.00% | ~2% | Do not launch paid acquisition |
| Medium Price + High Audience Fit | 33.00% | ~22% | Run a small validation test |

Sensitivity analysis correctly identified Trust as the top improvement lever for Scenarios 2 and 3. Engine exits cleanly with code 0.

## Next Recommended Step
Implement a configurable scenario runner or CLI interface that allows defining custom product profiles and viewing results, preparing the engine for integration testing and future API wrapping.

## Suggested Model
Claude Opus 4.6 — continued reasoning strength needed for scenario design and potential architecture decisions around API wrapping.
