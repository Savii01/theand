# Current Project State

## Last Completed Task
Diagnostic Engine Layer — Extended `prototype/probabilityEngine.ts`

## Timestamp
2026-04-29T12:17:42+01:00

## Model Used
Claude Sonnet 4.6 (Thinking)

---

## Current Phase
Prototype

The project is in the Prototype phase.

The foundational probability engine and diagnostic layer have both been implemented and verified. The engine can now accept structured founder answers, score them into ProductFactors, and run a full simulation pipeline.

---

## Stable Components

- `prototype/probabilityEngine.ts` — Full engine file containing:
  - **Decision Engine v0** (stable foundation)
    - Core probability calculation (`calculateSingleBuyerProbability`)
    - Buyer perception layer (`BuyerProfile` + `resolvePerceivedProductFactors`)
    - Monte Carlo simulation (`simulateMarket`)
    - Strategic advisory (`generateStrategicRecommendation`)
    - Sensitivity analysis (`analyzeSensitivity`)
  - **Diagnostic Engine Layer** (verified extension)
    - Structured diagnostic input types (Trust, Price, Clarity, Audience Fit, Urgency)
    - Hybrid scoring system (weighted base + rule overrides)
    - Diagnostic pipeline (`runDiagnostic`, `runDiagnosticScenario`)

---

## Experimental Components
- Scoring weights and thresholds (reasoning-based, not empirically calibrated)
- Buyer distribution weights (Nigerian-context estimates)
- Strategic recommendation tier thresholds

---

## Known Risks
- No seeded randomness — simulation results vary between runs
- No persistence or export of results
- No API layer yet
- No CLI interface — scenarios are hardcoded in the test section
- Self-reported founder inputs (e.g. buyer confidence) are subject to optimism bias

---

## Next Task

Build a configurable scenario runner / thin CLI inside `prototype/`:

- Accept a `DiagnosticInput` as a structured JSON argument
- Run the full diagnostic → simulation → recommendation → sensitivity pipeline
- Output structured JSON results to stdout
- Prepare the engine for future API wrapping

File suggestion: `prototype/scenarioRunner.ts`

This does NOT require modifying `probabilityEngine.ts`.
Import and reuse existing functions as a module.

---

## Suggested Model

Claude Sonnet 4.6

Reason:
CLI architecture, JSON schema design, and TypeScript module extraction are well within mid-tier reasoning. No heavy probability modeling required for this task.

---

End of Current Project State.