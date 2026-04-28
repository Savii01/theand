# Decision Engine v0 — Master Prompt

## Model
Claude Opus 4.6 (or GPT‑5 equivalent reasoning level)

## Phase
Prototype

## Purpose
Build the foundational deterministic probability engine for Theand.

This is the first core implementation of the synthetic Nigerian consumer decision simulation system.

---

# MASTER PROMPT — theand Decision Engine v0

You are a senior probabilistic systems architect and TypeScript engineer.

We are building the foundational logic engine for a product called theand.

theand is a synthetic consumer decision simulation engine designed to model Nigerian customer purchase behavior using structured probability and Bayesian reasoning.

This is NOT an AI model.
This is NOT machine learning.
This is deterministic probability + controlled randomness.

This must be written as a standalone TypeScript file.

No frameworks.
No Next.js.
No API.
No external libraries.
No database.
No environment variables.

Single file only:
prototype/probabilityEngine.ts

---

## 🎯 Objective

Build a structured probability engine that:

- Calculates purchase probability for a single buyer
- Simulates 1,000 synthetic Nigerian buyers
- Uses Bayesian-inspired updating logic
- Uses weighted factor adjustments
- Supports Monte Carlo style simulation
- Outputs aggregated insights

---

## 🧠 Core Philosophy

We are modeling:

P(Purchase | Price, Trust, Clarity, AudienceFit, Urgency)

Use Bayesian structure:

Posterior ∝ Prior × Likelihood

But do NOT overcomplicate with academic abstractions.

We want:

- Clear priors
- Controlled likelihood adjustments
- Normalized probability output between 0 and 1

---

## 📦 Factors to Include

Each buyer interaction should consider:

priceLevel: "low" | "medium" | "high"  
trustLevel: "low" | "medium" | "high"  
clarityLevel: "low" | "medium" | "high"  
audienceFit: "low" | "medium" | "high"  
urgency: "low" | "medium" | "high"

---

## 📊 Requirements

### 1️⃣ Base Prior

Define a baseline Nigerian purchase prior.
Example range: 0.15 to 0.25.

Document why you chose the number in comments.

---

### 2️⃣ Likelihood Adjustments

Each factor must:

- Increase probability if high
- Decrease probability if low
- Have realistic weight differences

Trust must influence more than clarity.  
Audience fit must influence more than urgency.  
High price must reduce probability significantly unless trust is high.

Interactions matter.

Example:
High price + High trust → softer penalty  
High price + Low trust → strong penalty  

Implement at least two interaction effects.

---

### 3️⃣ Single Buyer Function

Function signature:

calculateSingleBuyerProbability(input: ProductFactors): ProbabilityResult

Return shape:

{
  probability: number,
  breakdown: {
    priceImpact: number,
    trustImpact: number,
    clarityImpact: number,
    audienceImpact: number,
    urgencyImpact: number,
    interactionAdjustments: number
  }
}

Probability must be clamped between 0 and 1.

---

### 4️⃣ Synthetic Buyer Generator

Create a function that generates a buyer profile using weighted randomness.

Nigerian-inspired weighting example:

- Medium trust more common than high trust
- Price sensitivity slightly higher
- Medium clarity perception most common

Weights must NOT be uniform random.

Use structured probability distribution.

---

### 5️⃣ Monte Carlo Simulation

Function:

simulateMarket(product: ProductFactors, sampleSize: number)

Default sampleSize = 1000.

Requirements:

- Loop through generated buyers
- Compute probability
- Simulate purchase using random threshold
- Count conversions

Return shape:

{
  averageProbability: number,
  conversionRate: number,
  totalBuyers: number,
  totalConversions: number
}

---

### 6️⃣ Logging (Inside File)

At bottom of the file:

Run three test scenarios:

1. Cheap product, high trust
2. Expensive product, low trust
3. Medium price, high audience fit

Console log clean formatted output.

---

## 🧱 Architecture Constraints

- Pure TypeScript
- Strong typing
- No classes unless absolutely necessary
- Prefer pure functions
- Keep modular future extraction in mind
- No external dependencies

---

## 🔐 Security Consideration

- Avoid dynamic eval
- Avoid unsafe patterns
- Keep deterministic core pure

---

## 📈 Design Quality

The code must:

- Be readable
- Be commented where logic decisions are made
- Avoid magic numbers without explanation
- Separate constants clearly
- Be future-ready for API wrapping

---

## 🚫 Do NOT:

- Use machine learning libraries
- Use TensorFlow
- Use real external datasets
- Use API calls
- Build UI
- Overcomplicate Bayesian math

---

## ✅ Deliverable

Output only the complete TypeScript file.

No explanation.
No extra commentary.
Just the code.

---

## 🔐 Verification-Gated Documentation Rule

After completing the task:

1. Output ONLY the implementation (TypeScript file).
2. DO NOT generate documentation yet.
3. Wait for the developer to respond with:

✅ TASK VERIFIED

Only after that confirmation:

- Generate the task log file content.
- Generate updated docs/PROJECT_STATE.md content.
- Provide git commit and push commands.
- Suggest the next task and recommended model.

Do not assume verification.
Do not auto-generate logs.
Wait for explicit confirmation.