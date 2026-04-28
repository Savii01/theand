// =============================================================================
// Theand — Decision Engine v0 (Revised)
// Prototype Probability Engine
//
// Purpose:
//   Synthetic Nigerian consumer decision simulation engine.
//   Models Product Traits × Buyer Perception to predict purchase behavior.
//   Deterministic probability + controlled randomness.
//   Bayesian-inspired updating with weighted factor adjustments.
//
// Architecture:
//   Pure TypeScript. No frameworks. No external dependencies.
//   All functions are pure where possible.
//   Randomness is isolated to buyer generation and purchase simulation.
// =============================================================================

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type FactorLevel = "low" | "medium" | "high";

/** Product traits as set by the business — the objective product profile. */
interface ProductFactors {
  priceLevel: FactorLevel;
  trustLevel: FactorLevel;
  clarityLevel: FactorLevel;
  audienceFit: FactorLevel;
  urgency: FactorLevel;
}

/**
 * Buyer perception profile — subjective disposition of the consumer.
 * These are NOT product traits. They represent how the buyer filters reality.
 */
interface BuyerProfile {
  priceSensitivity: FactorLevel;   // How much price affects this buyer's decision
  trustSkepticism: FactorLevel;    // How skeptical this buyer is (inverts trust)
  clarityExpectation: FactorLevel; // How demanding this buyer is about clarity
  needFit: FactorLevel;            // How strong the buyer's need is for this category
  urgencyState: FactorLevel;       // How urgent the buyer's need is right now
}

interface ProbabilityBreakdown {
  priceImpact: number;
  trustImpact: number;
  clarityImpact: number;
  audienceImpact: number;
  urgencyImpact: number;
  interactionAdjustments: number;
}

interface ProbabilityResult {
  probability: number;
  breakdown: ProbabilityBreakdown;
}

interface SimulationResult {
  averageProbability: number;
  conversionRate: number;
  totalBuyers: number;
  totalConversions: number;
}

interface StrategicRecommendation {
  verdict: string;
  conversionRate: number;
  reasoning: string;
}

interface SensitivityResult {
  factor: string;
  currentLevel: FactorLevel;
  improvedLevel: FactorLevel | null;
  baselineConversionRate: number;
  projectedConversionRate: number;
  delta: number;
}

// -----------------------------------------------------------------------------
// Constants — Base Prior
// -----------------------------------------------------------------------------

/**
 * BASE_PRIOR: 0.18
 *
 * Nigerian e-commerce conversion rates range 1-3% for cold traffic,
 * 10-25% for warm/targeted audiences. We model a "warm lead" scenario.
 * 0.18 = 18% baseline intent-to-purchase before factor adjustments.
 */
const BASE_PRIOR = 0.18;

// -----------------------------------------------------------------------------
// Constants — Factor Weights
// -----------------------------------------------------------------------------

/**
 * Weight hierarchy (by design):
 *   trust (0.30)       > clarity (0.15)    — trust drives Nigerian commerce
 *   audienceFit (0.25) > urgency (0.10)    — relevance beats pressure
 *   price (0.20)                           — significant but modulated by trust
 * Total = 1.0
 */
const FACTOR_WEIGHTS = {
  price: 0.20,
  trust: 0.30,
  clarity: 0.15,
  audienceFit: 0.25,
  urgency: 0.10,
} as const;

// -----------------------------------------------------------------------------
// Constants — Likelihood Multipliers
// -----------------------------------------------------------------------------

/**
 * How each factor level adjusts the prior. Values > 1.0 increase, < 1.0 decrease.
 *
 * Price:    high price deters (0.5), low price mildly boosts (1.4)
 * Trust:    strongest swing. High trust (1.8) vs low trust (0.4)
 * Clarity:  moderate. Unclear loses buyers (0.6), clear helps (1.3)
 * Audience: strong when matched (1.6), irrelevant when not (0.5)
 * Urgency:  weakest. Nudge at high (1.3), mild drag at low (0.8)
 */
const LIKELIHOOD_MULTIPLIERS: Record<string, Record<FactorLevel, number>> = {
  price: { low: 1.4, medium: 1.0, high: 0.5 },
  trust: { low: 0.4, medium: 1.0, high: 1.8 },
  clarity: { low: 0.6, medium: 1.0, high: 1.3 },
  audienceFit: { low: 0.5, medium: 1.0, high: 1.6 },
  urgency: { low: 0.8, medium: 1.0, high: 1.3 },
};

// -----------------------------------------------------------------------------
// Constants — Perception Blending
// -----------------------------------------------------------------------------

/** Numeric mapping for factor levels used in perception blending. */
const LEVEL_SCORE: Record<FactorLevel, number> = {
  low: 0.2,
  medium: 0.5,
  high: 0.8,
};

/**
 * Blend weights: [productInfluence, buyerInfluence]
 *
 * Price:    product 0.7 / buyer 0.3 — actual price is primary, sensitivity modulates
 * Trust:    product 0.6 / buyer 0.4 — brand trust is primary, skepticism erodes
 * Clarity:  product 0.6 / buyer 0.4 — product clarity is primary, expectations raise bar
 * Audience: product 0.5 / buyer 0.5 — equal weight, both sides must align
 * Urgency:  product 0.3 / buyer 0.7 — urgency is primarily a buyer state
 */
const BLEND_WEIGHTS: Record<string, [number, number]> = {
  price: [0.7, 0.3],
  trust: [0.6, 0.4],
  clarity: [0.6, 0.4],
  audienceFit: [0.5, 0.5],
  urgency: [0.3, 0.7],
};

/** Thresholds for mapping blended scores back to FactorLevel. */
const LEVEL_THRESHOLDS = { lowCeiling: 0.35, highFloor: 0.65 };

// -----------------------------------------------------------------------------
// Constants — Buyer Distributions (Nigerian Context)
// -----------------------------------------------------------------------------

/**
 * Weighted distributions for synthetic buyer generation.
 * Format: [low, medium, high] — must sum to 1.0
 *
 * priceSensitivity: Nigerians are notably price-conscious
 * trustSkepticism:  significant due to fraud prevalence
 * clarityExpectation: moderate — most accept imperfect descriptions
 * needFit:          varied across population
 * urgencyState:     many browse without immediate intent
 */
const BUYER_DISTRIBUTIONS: Record<string, [number, number, number]> = {
  priceSensitivity: [0.20, 0.45, 0.35],
  trustSkepticism: [0.25, 0.40, 0.35],
  clarityExpectation: [0.30, 0.50, 0.20],
  needFit: [0.25, 0.45, 0.30],
  urgencyState: [0.40, 0.35, 0.25],
};

// -----------------------------------------------------------------------------
// Utility Functions
// -----------------------------------------------------------------------------

/**
 * CDF sampling: selects a factor level based on weighted probability.
 */
function weightedSelect(weights: [number, number, number]): FactorLevel {
  const rand = Math.random();
  const levels: FactorLevel[] = ["low", "medium", "high"];
  let cumulative = 0;
  for (let i = 0; i < weights.length; i++) {
    cumulative += weights[i];
    if (rand < cumulative) return levels[i];
  }
  return levels[levels.length - 1];
}

/**
 * Maps a numeric score back to a FactorLevel using thresholds.
 */
function scoreToLevel(score: number): FactorLevel {
  if (score < LEVEL_THRESHOLDS.lowCeiling) return "low";
  if (score > LEVEL_THRESHOLDS.highFloor) return "high";
  return "medium";
}

/**
 * Improves a factor level by one step. Returns null if already at "high".
 */
function improveFactor(level: FactorLevel): FactorLevel | null {
  if (level === "low") return "medium";
  if (level === "medium") return "high";
  return null; // Already at max
}

// -----------------------------------------------------------------------------
// Buyer Generation
// -----------------------------------------------------------------------------

/**
 * Generates a synthetic buyer profile using Nigerian-context weighted distributions.
 */
function generateSyntheticBuyer(): BuyerProfile {
  return {
    priceSensitivity: weightedSelect(BUYER_DISTRIBUTIONS.priceSensitivity),
    trustSkepticism: weightedSelect(BUYER_DISTRIBUTIONS.trustSkepticism),
    clarityExpectation: weightedSelect(BUYER_DISTRIBUTIONS.clarityExpectation),
    needFit: weightedSelect(BUYER_DISTRIBUTIONS.needFit),
    urgencyState: weightedSelect(BUYER_DISTRIBUTIONS.urgencyState),
  };
}

// -----------------------------------------------------------------------------
// Perception Resolution — Product × Buyer Blending
// -----------------------------------------------------------------------------

/**
 * Resolves how a specific buyer perceives a product.
 *
 * Each factor is blended between the product's objective trait and the
 * buyer's subjective disposition. The result is the buyer's perceived
 * version of the product — what actually drives their purchase decision.
 *
 * Key behaviors:
 * - Price: buyer sensitivity AMPLIFIES price pain (both scores blend directly)
 * - Trust: buyer skepticism INVERTS before blending (high skepticism = low trust contribution)
 * - Clarity: buyer expectation INVERTS before blending (high expectation = harder to impress)
 * - Audience fit: buyer needFit blends DIRECTLY (both positive — need meets targeting)
 * - Urgency: buyer urgencyState blends DIRECTLY (primarily buyer-driven)
 */
function resolvePerceivedProductFactors(
  product: ProductFactors,
  buyer: BuyerProfile
): ProductFactors {
  const [priceProductW, priceBuyerW] = BLEND_WEIGHTS.price;
  const [trustProductW, trustBuyerW] = BLEND_WEIGHTS.trust;
  const [clarityProductW, clarityBuyerW] = BLEND_WEIGHTS.clarity;
  const [audienceProductW, audienceBuyerW] = BLEND_WEIGHTS.audienceFit;
  const [urgencyProductW, urgencyBuyerW] = BLEND_WEIGHTS.urgency;

  // Price: both scores blend directly — sensitivity amplifies price pain
  const perceivedPrice = LEVEL_SCORE[product.priceLevel] * priceProductW
    + LEVEL_SCORE[buyer.priceSensitivity] * priceBuyerW;

  // Trust: invert skepticism — high skepticism reduces perceived trust
  const buyerTrustContribution = 1.0 - LEVEL_SCORE[buyer.trustSkepticism];
  const perceivedTrust = LEVEL_SCORE[product.trustLevel] * trustProductW
    + buyerTrustContribution * trustBuyerW;

  // Clarity: invert expectation — high expectation makes clarity seem worse
  const buyerClarityContribution = 1.0 - LEVEL_SCORE[buyer.clarityExpectation];
  const perceivedClarity = LEVEL_SCORE[product.clarityLevel] * clarityProductW
    + buyerClarityContribution * clarityBuyerW;

  // Audience fit: direct blend — product targeting meets buyer need
  const perceivedAudienceFit = LEVEL_SCORE[product.audienceFit] * audienceProductW
    + LEVEL_SCORE[buyer.needFit] * audienceBuyerW;

  // Urgency: direct blend — primarily buyer-driven
  const perceivedUrgency = LEVEL_SCORE[product.urgency] * urgencyProductW
    + LEVEL_SCORE[buyer.urgencyState] * urgencyBuyerW;

  return {
    priceLevel: scoreToLevel(perceivedPrice),
    trustLevel: scoreToLevel(perceivedTrust),
    clarityLevel: scoreToLevel(perceivedClarity),
    audienceFit: scoreToLevel(perceivedAudienceFit),
    urgency: scoreToLevel(perceivedUrgency),
  };
}

// -----------------------------------------------------------------------------
// Interaction Effects
// -----------------------------------------------------------------------------

/**
 * Computes non-linear interaction adjustments between correlated factors.
 *
 * Interaction 1: Price × Trust
 *   High price + High trust → +0.08 (premium brands accepted in Nigeria)
 *   High price + Low trust  → -0.12 (expensive + untrustworthy = rejection)
 *
 * Interaction 2: Audience Fit × Clarity
 *   High fit + High clarity → +0.06 (right audience + clear value = catalyst)
 *   Low fit + Low clarity   → -0.08 (wrong audience + confusion = walk away)
 */
function computeInteractionEffects(factors: ProductFactors): number {
  let adjustment = 0;

  if (factors.priceLevel === "high" && factors.trustLevel === "high") {
    adjustment += 0.08;
  } else if (factors.priceLevel === "high" && factors.trustLevel === "low") {
    adjustment -= 0.12;
  }

  if (factors.audienceFit === "high" && factors.clarityLevel === "high") {
    adjustment += 0.06;
  } else if (factors.audienceFit === "low" && factors.clarityLevel === "low") {
    adjustment -= 0.08;
  }

  return adjustment;
}

// -----------------------------------------------------------------------------
// Core Probability Calculation
// -----------------------------------------------------------------------------

/**
 * Calculates purchase probability for a single buyer-product interaction.
 *
 * Algorithm:
 *   1. Start with BASE_PRIOR (0.18)
 *   2. For each factor: impact = weight × (multiplier - 1.0)
 *   3. Add interaction effects
 *   4. Clamp to [0, 1]
 *
 * Uses additive adjustment (not multiplicative) to prevent extreme
 * probability collapse when multiple negative factors combine.
 */
function calculateSingleBuyerProbability(input: ProductFactors): ProbabilityResult {
  const priceImpact = FACTOR_WEIGHTS.price * (LIKELIHOOD_MULTIPLIERS.price[input.priceLevel] - 1.0);
  const trustImpact = FACTOR_WEIGHTS.trust * (LIKELIHOOD_MULTIPLIERS.trust[input.trustLevel] - 1.0);
  const clarityImpact = FACTOR_WEIGHTS.clarity * (LIKELIHOOD_MULTIPLIERS.clarity[input.clarityLevel] - 1.0);
  const audienceImpact = FACTOR_WEIGHTS.audienceFit * (LIKELIHOOD_MULTIPLIERS.audienceFit[input.audienceFit] - 1.0);
  const urgencyImpact = FACTOR_WEIGHTS.urgency * (LIKELIHOOD_MULTIPLIERS.urgency[input.urgency] - 1.0);
  const interactionAdjustments = computeInteractionEffects(input);

  const rawProbability = BASE_PRIOR + priceImpact + trustImpact + clarityImpact
    + audienceImpact + urgencyImpact + interactionAdjustments;

  const probability = Math.max(0, Math.min(1, rawProbability));

  return {
    probability,
    breakdown: {
      priceImpact, trustImpact, clarityImpact,
      audienceImpact, urgencyImpact, interactionAdjustments,
    },
  };
}

// -----------------------------------------------------------------------------
// Monte Carlo Simulation
// -----------------------------------------------------------------------------

/**
 * Runs a Monte Carlo simulation of market purchase behavior.
 *
 * For each synthetic buyer:
 *   1. Generate buyer profile from weighted distributions
 *   2. Resolve perceived product factors (Product × Buyer blending)
 *   3. Calculate probability using perceived factors
 *   4. Simulate purchase: random() < probability → purchased
 *   5. Aggregate results
 *
 * The product input now meaningfully affects outcomes because buyer
 * perception is anchored to the product's actual traits.
 */
function simulateMarket(
  product: ProductFactors,
  sampleSize: number = 1000
): SimulationResult {
  let totalProbability = 0;
  let totalConversions = 0;

  for (let i = 0; i < sampleSize; i++) {
    const buyer = generateSyntheticBuyer();
    const perceived = resolvePerceivedProductFactors(product, buyer);
    const result = calculateSingleBuyerProbability(perceived);
    totalProbability += result.probability;

    if (Math.random() < result.probability) {
      totalConversions++;
    }
  }

  return {
    averageProbability: totalProbability / sampleSize,
    conversionRate: totalConversions / sampleSize,
    totalBuyers: sampleSize,
    totalConversions,
  };
}

// -----------------------------------------------------------------------------
// Strategic Recommendation
// -----------------------------------------------------------------------------

/**
 * Generates a business-advisory recommendation based on simulation results.
 *
 * Thresholds (deterministic):
 *   < 10%  → Do not launch paid acquisition yet
 *   10-20% → Improve before spending
 *   20-30% → Run a small validation test
 *   30-45% → Ready for controlled launch
 *   > 45%  → Strong launch candidate
 */
function generateStrategicRecommendation(sim: SimulationResult): StrategicRecommendation {
  const rate = sim.conversionRate;

  if (rate < 0.10) {
    return {
      verdict: "Do not launch paid acquisition yet",
      conversionRate: rate,
      reasoning: "Projected conversion is below 10%. Spending on customer acquisition at this "
        + "stage would likely result in poor ROI. Focus on improving product positioning first.",
    };
  }
  if (rate < 0.20) {
    return {
      verdict: "Improve before spending",
      conversionRate: rate,
      reasoning: "Conversion potential sits between 10-20%. The product has some traction but "
        + "key factors need improvement before paid channels become viable.",
    };
  }
  if (rate < 0.30) {
    return {
      verdict: "Run a small validation test",
      conversionRate: rate,
      reasoning: "Conversion potential is in the 20-30% range. Consider a small paid test "
        + "with controlled budget to validate real-world performance before scaling.",
    };
  }
  if (rate < 0.45) {
    return {
      verdict: "Ready for controlled launch",
      conversionRate: rate,
      reasoning: "Conversion potential is strong at 30-45%. The product is well-positioned "
        + "for a controlled launch with measured spend and close monitoring.",
    };
  }
  return {
    verdict: "Strong launch candidate",
    conversionRate: rate,
    reasoning: "Conversion potential exceeds 45%. This product shows strong market fit. "
      + "Consider scaling acquisition aggressively with proper tracking in place.",
  };
}

// -----------------------------------------------------------------------------
// Sensitivity Analysis
// -----------------------------------------------------------------------------

/**
 * Tests how improving each product factor by one level changes conversion.
 *
 * For each factor:
 *   - If already "high", skip (no improvement possible)
 *   - Otherwise, improve by one level (low→medium, medium→high)
 *   - Run simulation with improved product
 *   - Measure conversion delta vs baseline
 *   - Return results sorted by delta (biggest opportunity first)
 */
function analyzeSensitivity(
  product: ProductFactors,
  baselineConversionRate: number,
  sampleSize: number = 1000
): SensitivityResult[] {
  const factors: { key: keyof ProductFactors; label: string }[] = [
    { key: "priceLevel", label: "Price" },
    { key: "trustLevel", label: "Trust" },
    { key: "clarityLevel", label: "Clarity" },
    { key: "audienceFit", label: "Audience Fit" },
    { key: "urgency", label: "Urgency" },
  ];

  const results: SensitivityResult[] = [];

  for (const { key, label } of factors) {
    const currentLevel = product[key];
    const improved = improveFactor(currentLevel);

    if (improved === null) {
      // Already at max — no improvement possible
      results.push({
        factor: label,
        currentLevel,
        improvedLevel: null,
        baselineConversionRate,
        projectedConversionRate: baselineConversionRate,
        delta: 0,
      });
      continue;
    }

    // Create improved product variant
    const improvedProduct: ProductFactors = { ...product, [key]: improved };
    const sim = simulateMarket(improvedProduct, sampleSize);

    results.push({
      factor: label,
      currentLevel,
      improvedLevel: improved,
      baselineConversionRate,
      projectedConversionRate: sim.conversionRate,
      delta: sim.conversionRate - baselineConversionRate,
    });
  }

  // Sort by delta descending — biggest improvement opportunity first
  results.sort((a, b) => b.delta - a.delta);
  return results;
}

// -----------------------------------------------------------------------------
// Console Output Formatting
// -----------------------------------------------------------------------------

function toPercent(value: number): string {
  return (value * 100).toFixed(2) + "%";
}

function formatImpact(value: number): string {
  const sign = value >= 0 ? "+" : "";
  return sign + (value * 100).toFixed(2) + "%";
}

function logSingleResult(label: string, factors: ProductFactors, result: ProbabilityResult): void {
  console.log(`\n${"=".repeat(64)}`);
  console.log(`  ${label}`);
  console.log(`${"=".repeat(64)}`);
  console.log(`  Product Factors:`);
  console.log(`    Price:        ${factors.priceLevel}`);
  console.log(`    Trust:        ${factors.trustLevel}`);
  console.log(`    Clarity:      ${factors.clarityLevel}`);
  console.log(`    Audience Fit: ${factors.audienceFit}`);
  console.log(`    Urgency:      ${factors.urgency}`);
  console.log(`  Breakdown:`);
  console.log(`    Base Prior:              ${toPercent(BASE_PRIOR)}`);
  console.log(`    Price Impact:            ${formatImpact(result.breakdown.priceImpact)}`);
  console.log(`    Trust Impact:            ${formatImpact(result.breakdown.trustImpact)}`);
  console.log(`    Clarity Impact:          ${formatImpact(result.breakdown.clarityImpact)}`);
  console.log(`    Audience Impact:         ${formatImpact(result.breakdown.audienceImpact)}`);
  console.log(`    Urgency Impact:          ${formatImpact(result.breakdown.urgencyImpact)}`);
  console.log(`    Interaction Adjustments: ${formatImpact(result.breakdown.interactionAdjustments)}`);
  console.log(`  ─────────────────────────────────────`);
  console.log(`  ▸ Purchase Probability:    ${toPercent(result.probability)}`);
}

function logSimulationResult(label: string, factors: ProductFactors, result: SimulationResult): void {
  console.log(`\n  ┌─ SIMULATION: ${label}`);
  console.log(`  │  Buyers: ${result.totalBuyers}`);
  console.log(`  │  Avg Probability:   ${toPercent(result.averageProbability)}`);
  console.log(`  │  Conversion Rate:   ${toPercent(result.conversionRate)}`);
  console.log(`  └  Conversions:       ${result.totalConversions} / ${result.totalBuyers}`);
}

function logRecommendation(rec: StrategicRecommendation): void {
  console.log(`\n  ★ RECOMMENDATION: ${rec.verdict}`);
  console.log(`    ${rec.reasoning}`);
}

function logSensitivity(results: SensitivityResult[]): void {
  console.log(`\n  ◆ SENSITIVITY ANALYSIS — Improvement Opportunities:`);
  for (const r of results) {
    if (r.improvedLevel === null) {
      console.log(`    ${r.factor}: already at HIGH (no improvement possible)`);
    } else {
      const arrow = r.delta >= 0 ? "↑" : "↓";
      console.log(
        `    ${r.factor}: ${r.currentLevel} → ${r.improvedLevel}  |  `
        + `${toPercent(r.baselineConversionRate)} → ${toPercent(r.projectedConversionRate)}  `
        + `(${arrow} ${formatImpact(r.delta)})`
      );
    }
  }
  if (results.length > 0 && results[0].delta > 0) {
    console.log(`\n    ▸ Top lever: Improve "${results[0].factor}" for greatest conversion lift.`);
  }
}

// -----------------------------------------------------------------------------
// Full Scenario Runner
// -----------------------------------------------------------------------------

function runScenario(label: string, product: ProductFactors): void {
  // Single buyer (direct product factors, no perception layer)
  const singleResult = calculateSingleBuyerProbability(product);
  logSingleResult(label, product, singleResult);

  // Market simulation (product × buyer perception)
  const sim = simulateMarket(product, 1000);
  logSimulationResult(label, product, sim);

  // Strategic recommendation
  const rec = generateStrategicRecommendation(sim);
  logRecommendation(rec);

  // Sensitivity analysis
  const sensitivity = analyzeSensitivity(product, sim.conversionRate, 1000);
  logSensitivity(sensitivity);
}

// -----------------------------------------------------------------------------
// Test Scenarios
// -----------------------------------------------------------------------------

console.log("\n╔════════════════════════════════════════════════════════════════╗");
console.log("║     Theand — Decision Engine v0 (Revised) — Test Suite       ║");
console.log("║     Product Traits × Buyer Perception Model                  ║");
console.log("╚════════════════════════════════════════════════════════════════╝");

// Scenario 1: Cheap product, high trust
// Expected: Strong conversion. Low price + high trust should outperform baseline significantly.
runScenario("Scenario 1: Cheap Product, High Trust", {
  priceLevel: "low",
  trustLevel: "high",
  clarityLevel: "medium",
  audienceFit: "medium",
  urgency: "medium",
});

// Scenario 2: Expensive product, low trust
// Expected: Very weak conversion. High price + low trust + interaction penalty.
runScenario("Scenario 2: Expensive Product, Low Trust", {
  priceLevel: "high",
  trustLevel: "low",
  clarityLevel: "medium",
  audienceFit: "medium",
  urgency: "medium",
});

// Scenario 3: Medium price, high audience fit
// Expected: Moderate conversion, between scenario 1 and 2.
runScenario("Scenario 3: Medium Price, High Audience Fit", {
  priceLevel: "medium",
  trustLevel: "medium",
  clarityLevel: "medium",
  audienceFit: "high",
  urgency: "medium",
});

console.log(`\n${"─".repeat(64)}`);
console.log("  Engine: Theand Decision Engine v0 (Revised)");
console.log("  Model:  Product Traits × Buyer Perception");
console.log("  Status: All scenarios complete");
console.log(`${"─".repeat(64)}\n`);
