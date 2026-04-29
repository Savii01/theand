# Diagnostic Engine Layer — Prototype

## Timestamp
2026-04-29T12:17:42+01:00

## Model Used
Claude Sonnet 4.6 (Thinking)

## Objective
Extend the stable Decision Engine v0 with a Diagnostic Engine Layer inside `prototype/probabilityEngine.ts`. The layer converts structured founder answers into `ProductFactors` using a hybrid scoring system (weighted base scores + rule-based overrides), then feeds those factors into the existing simulation pipeline.

## Context
Previous task: Decision Engine v0 (Revised) — verified 2026-04-28.
Log reference: `docs/prototype/logs/2026-04-28-1746-decision-engine-v0.md`

The existing probability engine, perception blending, simulation, recommendation, and sensitivity logic were treated as stable and were not modified.

## What Was Implemented

### New Types Added
- `TrustDiagnosticInput` — testimonials, secure payment, refund policy, brand maturity, first-buyer confidence
- `PriceDiagnosticInput` — competitor comparison, audience price sensitivity, flexible payment
- `ClarityDiagnosticInput` — value proposition, pricing clarity, delivery info, jargon use
- `AudienceFitDiagnosticInput` — real user testing, demand evidence, problem urgency
- `UrgencyDiagnosticInput` — urgent pain, seasonality, necessity type
- `DiagnosticInput` — full composite input with label
- `DiagnosticScoreBreakdown` — rawScore, maxPossibleScore, normalizedScore, derivedLevel, overridesApplied
- `DiagnosticResult` — per-factor breakdowns + derivedProductFactors

### Scoring Constants Added
- `TRUST_WEIGHTS` — max 100pts: testimonials (30), secure payment (20), refund (15), maturity (15), confidence 1-10 × 2 (20)
- `PRICE_WEIGHTS` — max 100pts: competitor comparison (50), sensitivity (30), flexible payment (20)
- `CLARITY_WEIGHTS` — max 100pts: value prop (40), pricing (25), delivery (20), no-jargon bonus (15)
- `AUDIENCE_WEIGHTS` — max 100pts: real user testing (35), demand evidence (40), problem urgency (25)
- `URGENCY_WEIGHTS` — max 100pts: urgent pain (45), seasonal (20), necessity type (35)

### Scoring Functions Added
- `scoreToFactorLevel(normalizedScore)` — maps [0,1] to FactorLevel with conservative thresholds (0.35/0.65)
- `scoreTrust()` — with override: 0 testimonials + no refund + no secure payment → forced LOW
- `scorePrice()` — inverted mapping (high score = low resistance). Override: more expensive + high sensitivity → downgrade one level
- `scoreClarity()` — with override: no value prop + no pricing clarity → forced LOW
- `scoreAudienceFit()` — with override: no user testing + no demand evidence → cap at MEDIUM
- `scoreUrgency()` — no overrides; softer signal

### Pipeline Functions Added
- `runDiagnostic(input)` — runs all five scoring functions, assembles `DiagnosticResult` with `derivedProductFactors`
- `runDiagnosticScenario(input)` — full pipeline: diagnostic → simulation → recommendation → sensitivity, with structured console output

### Test Scenario Added
Scenario 4: Nigerian skincare brand (diagnostic-driven)
- 5 testimonials, Paystack, refund policy, new brand, 6/10 confidence
- Similar pricing, high price sensitivity, no flex payment
- Clear value prop and pricing, no delivery info, no jargon
- No user testing, 30+ DM demand signals, moderate problem urgency
- Discretionary, non-seasonal, no urgent pain

## Files Created
- `docs/prototype/logs/2026-04-29-1217-diagnostic-engine-layer.md` (this file)

## Files Modified
- `prototype/probabilityEngine.ts` — Diagnostic Engine Layer injected before test scenarios section. No existing logic modified.

## Key Decisions

1. **Single file extension** — All new code inserted before the test scenarios section as a clearly demarcated `// === Diagnostic Engine Layer ===` block. No existing functions touched.

2. **Price mapping is inverted** — A high affordability score maps to `priceLevel: "low"` because the engine interprets `priceLevel` as resistance. This is documented in the scoring constants.

3. **Conservative thresholds** — `scoreToFactorLevel` uses 0.35/0.65 (not 0.33/0.67) to avoid inflating scores. A product must clearly earn HIGH.

4. **Trust penalizes lack of signals, not newness** — A new brand can still achieve HIGH trust if it has secure payment, a refund policy, and some testimonials. Brand maturity contributes only 15pts of 100.

5. **Audience fit cap at MEDIUM** — Without any validation (no testing, no demand evidence), HIGH audience fit is an assumption, not evidence. The override enforces honesty.

## Known Limitations
- Buyer confidence score (1-10) is self-reported by founder — subject to optimism bias
- Sensitivity analysis for diagnostic scenarios has stochastic variance (random buyer generation)
- No calibration data — scoring weights are reasoning-based, not empirically trained
- Price mapping inversion may be non-intuitive for future contributors (documented in code)

## Validation Summary

Scenario 4 (Nigerian skincare brand) produced:

| Factor | Score | Level |
|---|---|---|
| Trust | 69/100 | HIGH |
| Price | 25/100 | HIGH (resistance) |
| Clarity | 80/100 | HIGH |
| Audience Fit | 52/100 | MEDIUM |
| Urgency | 15/100 | LOW |

Simulation: ~32% conversion rate → "Ready for controlled launch"
Top lever: Improve Audience Fit (get real users to test)
Exit code: 0. All 4 scenarios ran cleanly.

## Next Recommended Step
Build a configurable scenario runner or thin CLI that accepts a `DiagnosticInput` as a JSON argument, runs the full pipeline, and outputs structured JSON results — preparing the engine for API wrapping.

## Suggested Model
Claude Sonnet 4.6 or Claude Opus 4.6 — architecture decisions for CLI design and JSON output schema.
