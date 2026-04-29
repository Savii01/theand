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

// =============================================================================
// Diagnostic Engine Layer
// =============================================================================
//
// Purpose:
//   Converts structured founder answers into ProductFactors using a hybrid
//   scoring system: weighted base scores + rule-based overrides.
//   The derived ProductFactors feed directly into the existing simulation engine.
//
// Design:
//   1. Founder answers DiagnosticInput questions per factor
//   2. Each factor is scored using weighted sub-questions
//   3. Rule overrides catch unrealistic edge cases
//   4. Scores map to FactorLevel (low | medium | high)
//   5. Derived ProductFactors run through simulateMarket → recommendation → sensitivity

// -----------------------------------------------------------------------------
// Diagnostic Types
// -----------------------------------------------------------------------------

/** Trust diagnostic inputs — measures trust readiness, not brand age. */
interface TrustDiagnosticInput {
  verifiedTestimonials: number;          // Count of verified buyer testimonials
  hasSecurePayment: boolean;             // Secure payment provider present (e.g. Paystack, Stripe)
  hasRefundPolicy: boolean;              // Clear refund/return policy stated
  brandMaturity: "new" | "emerging" | "established"; // Age/recognition of brand
  firstTimeBuyerConfidence: number;      // 1–10: how confident would a cautious first buyer feel?
}

/** Price diagnostic inputs — measures buyer price resistance, not absolute price. */
interface PriceDiagnosticInput {
  competitorComparison: "cheaper" | "similar" | "more_expensive";
  audiencePriceSensitivity: "low" | "medium" | "high";
  hasFlexiblePayment: boolean;           // Installment, BNPL, or flexible payment option
}

/** Clarity diagnostic inputs — measures how easy the product is to understand. */
interface ClarityDiagnosticInput {
  hasClearValueProposition: boolean;     // One clear sentence explaining what it does
  hasClearPricing: boolean;              // Price is stated clearly upfront
  hasClearDeliveryInfo: boolean;         // Delivery time and method are stated
  usesJargon: boolean;                   // Technical jargon that average buyer may not understand
}

/** Audience fit diagnostic inputs — measures validated market demand. */
interface AudienceFitDiagnosticInput {
  hasBeenTestedWithRealUsers: boolean;   // Product tested with real target users
  hasDemandEvidence: boolean;            // Pre-orders, waitlist, past buyers, or repeat requests
  problemUrgency: "optional" | "moderate" | "urgent"; // How urgent is the problem solved
}

/** Urgency diagnostic inputs — measures time-pressure and necessity. */
interface UrgencyDiagnosticInput {
  solvesUrgentPain: boolean;             // Is the problem painful enough to act on now?
  isSeasonal: boolean;                   // Is purchase demand tied to a season or event?
  necessity: "luxury" | "discretionary" | "necessity"; // Category of need
}

/** Full diagnostic input — all factors combined. */
interface DiagnosticInput {
  label: string;                         // Name or description of the product being assessed
  trust: TrustDiagnosticInput;
  price: PriceDiagnosticInput;
  clarity: ClarityDiagnosticInput;
  audienceFit: AudienceFitDiagnosticInput;
  urgency: UrgencyDiagnosticInput;
}

/** Score breakdown for a single diagnostic factor. */
interface DiagnosticScoreBreakdown {
  rawScore: number;                      // Sum of weighted sub-scores before normalization
  maxPossibleScore: number;              // Maximum score achievable for this factor
  normalizedScore: number;               // rawScore / maxPossibleScore → [0, 1]
  derivedLevel: FactorLevel;             // Mapped to low | medium | high
  overridesApplied: string[];            // List of override rules that fired
}

/** Full diagnostic result — one breakdown per factor. */
interface DiagnosticResult {
  label: string;
  trust: DiagnosticScoreBreakdown;
  price: DiagnosticScoreBreakdown;
  clarity: DiagnosticScoreBreakdown;
  audienceFit: DiagnosticScoreBreakdown;
  urgency: DiagnosticScoreBreakdown;
  derivedProductFactors: ProductFactors;
}

// -----------------------------------------------------------------------------
// Diagnostic Scoring Constants
// -----------------------------------------------------------------------------

/**
 * Trust scoring weights.
 * Total max = 100 points before normalization.
 *
 * Testimonials (30): social proof is the primary trust signal in Nigeria
 * Secure payment (20): Paystack/Stripe presence reduces perceived scam risk
 * Refund policy (15): reduces buyer risk — critical for first-time buyers
 * Brand maturity (15): new=0, emerging=8, established=15
 * First-buyer confidence 1-10 scaled to 20pts: captures holistic gut-check
 */
const TRUST_WEIGHTS = {
  testimonials: {
    none: 0,       // 0 testimonials
    few: 12,       // 1–3 testimonials
    some: 22,      // 4–9 testimonials
    many: 30,      // 10+ testimonials
  },
  securePayment: 20,
  refundPolicy: 15,
  brandMaturity: { new: 0, emerging: 8, established: 15 },
  confidenceScale: 2,   // points per confidence point (1-10) × 2 = max 20
  MAX: 100,
} as const;

/**
 * Price scoring weights.
 * Lower score = lower buyer resistance = higher perceived affordability.
 * We INVERT this at derivation: high affordability → "low" priceLevel.
 *
 * Competitor comparison (50): direct price positioning signal
 * Sensitivity (30): audience sensitivity modulates resistance
 * Flexible payment (20): reduces upfront resistance
 */
const PRICE_WEIGHTS = {
  comparison: { cheaper: 50, similar: 25, more_expensive: 0 },
  sensitivity: { low: 30, medium: 15, high: 0 },
  flexiblePayment: 20,
  MAX: 100,
} as const;

/**
 * Clarity scoring weights. Max = 100.
 *
 * Value proposition (40): most important — if unclear, nothing else matters
 * Clear pricing (25): price clarity reduces hesitation
 * Delivery info (20): reduces uncertainty for Nigerian buyers (delivery issues common)
 * No jargon (15): jargon use SUBTRACTS points
 */
const CLARITY_WEIGHTS = {
  valueProposition: 40,
  clearPricing: 25,
  deliveryInfo: 20,
  noJargonBonus: 15,   // added if NOT using jargon
  MAX: 100,
} as const;

/**
 * Audience fit scoring weights. Max = 100.
 *
 * Real user testing (35): strongest signal of product-market fit
 * Demand evidence (40): pre-orders, waitlist, repeat requests
 * Problem urgency (25): optional=0, moderate=12, urgent=25
 */
const AUDIENCE_WEIGHTS = {
  realUserTesting: 35,
  demandEvidence: 40,
  problemUrgency: { optional: 0, moderate: 12, urgent: 25 },
  MAX: 100,
} as const;

/**
 * Urgency scoring weights. Max = 100.
 *
 * Solves urgent pain (45): primary urgency signal
 * Seasonal (20): seasonal products have time-limited demand windows
 * Necessity (35): luxury=0, discretionary=15, necessity=35
 *
 * Note: urgency is intentionally weighted lower in the probability engine (0.10).
 * Scoring here reflects urgency quality, not its final probability weight.
 */
const URGENCY_WEIGHTS = {
  urgentPain: 45,
  seasonal: 20,
  necessity: { luxury: 0, discretionary: 15, necessity: 35 },
  MAX: 100,
} as const;

// -----------------------------------------------------------------------------
// Diagnostic Level Derivation
// -----------------------------------------------------------------------------

/**
 * Maps a normalized score [0, 1] to a FactorLevel.
 *
 * Thresholds:
 *   < 0.35 → low
 *   0.35–0.65 → medium
 *   > 0.65 → high
 *
 * These are intentionally conservative — a product must clearly demonstrate
 * strength to earn "high" rather than defaulting to it.
 */
function scoreToFactorLevel(normalizedScore: number): FactorLevel {
  if (normalizedScore < 0.35) return "low";
  if (normalizedScore > 0.65) return "high";
  return "medium";
}

// -----------------------------------------------------------------------------
// Diagnostic Scoring Functions
// -----------------------------------------------------------------------------

/**
 * Scores trust from diagnostic inputs using weighted sub-scoring + override rules.
 *
 * Override rule:
 *   If testimonials = 0 AND no refund policy AND no secure payment
 *   → Force trust to LOW regardless of confidence score.
 *   Reasoning: a cautious buyer encountering zero social proof, no refund
 *   guarantee, and no trusted payment has almost no reason to trust.
 */
function scoreTrust(input: TrustDiagnosticInput): DiagnosticScoreBreakdown {
  const overrides: string[] = [];

  // Score testimonials tier
  let testimonialScore: number;
  if (input.verifiedTestimonials === 0) {
    testimonialScore = TRUST_WEIGHTS.testimonials.none;
  } else if (input.verifiedTestimonials <= 3) {
    testimonialScore = TRUST_WEIGHTS.testimonials.few;
  } else if (input.verifiedTestimonials <= 9) {
    testimonialScore = TRUST_WEIGHTS.testimonials.some;
  } else {
    testimonialScore = TRUST_WEIGHTS.testimonials.many;
  }

  const paymentScore = input.hasSecurePayment ? TRUST_WEIGHTS.securePayment : 0;
  const refundScore = input.hasRefundPolicy ? TRUST_WEIGHTS.refundPolicy : 0;
  const maturityScore = TRUST_WEIGHTS.brandMaturity[input.brandMaturity];

  // Clamp confidence to 1-10 range defensively
  const confidence = Math.max(1, Math.min(10, input.firstTimeBuyerConfidence));
  const confidenceScore = confidence * TRUST_WEIGHTS.confidenceScale;

  const rawScore = testimonialScore + paymentScore + refundScore + maturityScore + confidenceScore;
  const normalizedScore = rawScore / TRUST_WEIGHTS.MAX;
  let derivedLevel = scoreToFactorLevel(normalizedScore);

  // Override: zero proof of any kind → forced LOW
  if (
    input.verifiedTestimonials === 0 &&
    !input.hasRefundPolicy &&
    !input.hasSecurePayment
  ) {
    derivedLevel = "low";
    overrides.push("FORCED LOW: No testimonials + no refund policy + no secure payment");
  }

  return { rawScore, maxPossibleScore: TRUST_WEIGHTS.MAX, normalizedScore, derivedLevel, overridesApplied: overrides };
}

/**
 * Scores price resistance from diagnostic inputs.
 *
 * Note: HIGHER score = MORE affordable (lower resistance).
 * This maps to priceLevel: high score → "low" priceLevel (affordable).
 *
 * Override rule:
 *   If more expensive AND high audience price sensitivity
 *   → Downgrade derived level by one step.
 *   Reasoning: premium pricing into a price-sensitive market is a compounded risk.
 */
function scorePrice(input: PriceDiagnosticInput): DiagnosticScoreBreakdown {
  const overrides: string[] = [];

  const comparisonScore = PRICE_WEIGHTS.comparison[input.competitorComparison];
  const sensitivityScore = PRICE_WEIGHTS.sensitivity[input.audiencePriceSensitivity];
  const flexScore = input.hasFlexiblePayment ? PRICE_WEIGHTS.flexiblePayment : 0;

  const rawScore = comparisonScore + sensitivityScore + flexScore;
  const normalizedScore = rawScore / PRICE_WEIGHTS.MAX;

  // Higher normalized = more affordable = lower price resistance
  // Map: high score → low priceLevel (product feels cheap/accessible)
  //      low score  → high priceLevel (product feels expensive/resistant)
  let derivedLevel: FactorLevel;
  if (normalizedScore > 0.65) {
    derivedLevel = "low";       // Affordable — low price resistance
  } else if (normalizedScore >= 0.35) {
    derivedLevel = "medium";
  } else {
    derivedLevel = "high";      // Expensive — high price resistance
  }

  // Override: more expensive + highly sensitive audience → downgrade one level
  if (
    input.competitorComparison === "more_expensive" &&
    input.audiencePriceSensitivity === "high"
  ) {
    if (derivedLevel === "medium") derivedLevel = "high";
    // If already "high", stays high
    overrides.push("DOWNGRADED: More expensive product facing high price-sensitivity audience");
  }

  return { rawScore, maxPossibleScore: PRICE_WEIGHTS.MAX, normalizedScore, derivedLevel, overridesApplied: overrides };
}

/**
 * Scores clarity from diagnostic inputs.
 *
 * Override rule:
 *   If no clear value proposition AND pricing is unclear
 *   → Force clarity to LOW.
 *   Reasoning: without a clear "what it is" and "what it costs",
 *   a buyer cannot make an informed decision.
 */
function scoreClarity(input: ClarityDiagnosticInput): DiagnosticScoreBreakdown {
  const overrides: string[] = [];

  const vpScore = input.hasClearValueProposition ? CLARITY_WEIGHTS.valueProposition : 0;
  const pricingScore = input.hasClearPricing ? CLARITY_WEIGHTS.clearPricing : 0;
  const deliveryScore = input.hasClearDeliveryInfo ? CLARITY_WEIGHTS.deliveryInfo : 0;
  // Jargon SUBTRACTS from clarity — not using jargon earns the bonus
  const jargonScore = input.usesJargon ? 0 : CLARITY_WEIGHTS.noJargonBonus;

  const rawScore = vpScore + pricingScore + deliveryScore + jargonScore;
  const normalizedScore = rawScore / CLARITY_WEIGHTS.MAX;
  let derivedLevel = scoreToFactorLevel(normalizedScore);

  // Override: no value prop + no pricing clarity = forced LOW
  if (!input.hasClearValueProposition && !input.hasClearPricing) {
    derivedLevel = "low";
    overrides.push("FORCED LOW: No clear value proposition and pricing is unclear");
  }

  return { rawScore, maxPossibleScore: CLARITY_WEIGHTS.MAX, normalizedScore, derivedLevel, overridesApplied: overrides };
}

/**
 * Scores audience fit from diagnostic inputs.
 *
 * Override rule:
 *   If no real user testing AND no demand evidence
 *   → Cap audience fit at MEDIUM maximum.
 *   Reasoning: without any validation signal, we cannot justify claiming
 *   high audience fit — it's an assumption, not evidence.
 */
function scoreAudienceFit(input: AudienceFitDiagnosticInput): DiagnosticScoreBreakdown {
  const overrides: string[] = [];

  const testingScore = input.hasBeenTestedWithRealUsers ? AUDIENCE_WEIGHTS.realUserTesting : 0;
  const demandScore = input.hasDemandEvidence ? AUDIENCE_WEIGHTS.demandEvidence : 0;
  const urgencyScore = AUDIENCE_WEIGHTS.problemUrgency[input.problemUrgency];

  const rawScore = testingScore + demandScore + urgencyScore;
  const normalizedScore = rawScore / AUDIENCE_WEIGHTS.MAX;
  let derivedLevel = scoreToFactorLevel(normalizedScore);

  // Override: no validation of any kind → cap at medium
  if (!input.hasBeenTestedWithRealUsers && !input.hasDemandEvidence) {
    if (derivedLevel === "high") {
      derivedLevel = "medium";
      overrides.push("CAPPED AT MEDIUM: No user testing and no demand evidence");
    }
  }

  return { rawScore, maxPossibleScore: AUDIENCE_WEIGHTS.MAX, normalizedScore, derivedLevel, overridesApplied: overrides };
}

/**
 * Scores urgency from diagnostic inputs.
 * No override rules — urgency is a softer signal and is already weighted
 * lowest in the probability engine (0.10).
 */
function scoreUrgency(input: UrgencyDiagnosticInput): DiagnosticScoreBreakdown {
  const painScore = input.solvesUrgentPain ? URGENCY_WEIGHTS.urgentPain : 0;
  const seasonalScore = input.isSeasonal ? URGENCY_WEIGHTS.seasonal : 0;
  const necessityScore = URGENCY_WEIGHTS.necessity[input.necessity];

  const rawScore = painScore + seasonalScore + necessityScore;
  const normalizedScore = rawScore / URGENCY_WEIGHTS.MAX;
  const derivedLevel = scoreToFactorLevel(normalizedScore);

  return {
    rawScore,
    maxPossibleScore: URGENCY_WEIGHTS.MAX,
    normalizedScore,
    derivedLevel,
    overridesApplied: [],
  };
}

// -----------------------------------------------------------------------------
// Diagnostic Pipeline
// -----------------------------------------------------------------------------

/**
 * Runs the full diagnostic pipeline on a DiagnosticInput.
 * Returns a DiagnosticResult with per-factor breakdowns and derived ProductFactors.
 */
function runDiagnostic(input: DiagnosticInput): DiagnosticResult {
  const trust = scoreTrust(input.trust);
  const price = scorePrice(input.price);
  const clarity = scoreClarity(input.clarity);
  const audienceFit = scoreAudienceFit(input.audienceFit);
  const urgency = scoreUrgency(input.urgency);

  const derivedProductFactors: ProductFactors = {
    priceLevel: price.derivedLevel,
    trustLevel: trust.derivedLevel,
    clarityLevel: clarity.derivedLevel,
    audienceFit: audienceFit.derivedLevel,
    urgency: urgency.derivedLevel,
  };

  return {
    label: input.label,
    trust,
    price,
    clarity,
    audienceFit,
    urgency,
    derivedProductFactors,
  };
}

// -----------------------------------------------------------------------------
// Diagnostic Output Formatting
// -----------------------------------------------------------------------------

function logFactorBreakdown(name: string, b: DiagnosticScoreBreakdown): void {
  const pct = ((b.normalizedScore) * 100).toFixed(1);
  console.log(`  ${name}:`);
  console.log(`    Raw Score:        ${b.rawScore} / ${b.maxPossibleScore}  (${pct}%)`);
  console.log(`    Derived Level:    ${b.derivedLevel.toUpperCase()}`);
  if (b.overridesApplied.length > 0) {
    for (const o of b.overridesApplied) {
      console.log(`    ⚠ Override:       ${o}`);
    }
  } else {
    console.log(`    Overrides:        none`);
  }
}

/**
 * Runs and prints the full diagnostic-driven scenario:
 * Diagnostic → ProductFactors → Simulation → Recommendation → Sensitivity
 */
function runDiagnosticScenario(input: DiagnosticInput): void {
  const diag = runDiagnostic(input);

  console.log(`\n${"═".repeat(64)}`);
  console.log(`  DIAGNOSTIC: ${diag.label}`);
  console.log(`${"═".repeat(64)}`);

  console.log(`\n  ── Raw Diagnostic Inputs ──`);
  console.log(`  Trust:`);
  console.log(`    Testimonials:        ${input.trust.verifiedTestimonials}`);
  console.log(`    Secure Payment:      ${input.trust.hasSecurePayment ? "Yes" : "No"}`);
  console.log(`    Refund Policy:       ${input.trust.hasRefundPolicy ? "Yes" : "No"}`);
  console.log(`    Brand Maturity:      ${input.trust.brandMaturity}`);
  console.log(`    Buyer Confidence:    ${input.trust.firstTimeBuyerConfidence}/10`);
  console.log(`  Price:`);
  console.log(`    vs Competitors:      ${input.price.competitorComparison.replace("_", " ")}`);
  console.log(`    Audience Sensitivity: ${input.price.audiencePriceSensitivity}`);
  console.log(`    Flexible Payment:    ${input.price.hasFlexiblePayment ? "Yes" : "No"}`);
  console.log(`  Clarity:`);
  console.log(`    Clear Value Prop:    ${input.clarity.hasClearValueProposition ? "Yes" : "No"}`);
  console.log(`    Clear Pricing:       ${input.clarity.hasClearPricing ? "Yes" : "No"}`);
  console.log(`    Clear Delivery:      ${input.clarity.hasClearDeliveryInfo ? "Yes" : "No"}`);
  console.log(`    Uses Jargon:         ${input.clarity.usesJargon ? "Yes" : "No"}`);
  console.log(`  Audience Fit:`);
  console.log(`    Tested w/ Users:     ${input.audienceFit.hasBeenTestedWithRealUsers ? "Yes" : "No"}`);
  console.log(`    Demand Evidence:     ${input.audienceFit.hasDemandEvidence ? "Yes" : "No"}`);
  console.log(`    Problem Urgency:     ${input.audienceFit.problemUrgency}`);
  console.log(`  Urgency:`);
  console.log(`    Urgent Pain:         ${input.urgency.solvesUrgentPain ? "Yes" : "No"}`);
  console.log(`    Seasonal:            ${input.urgency.isSeasonal ? "Yes" : "No"}`);
  console.log(`    Necessity Type:      ${input.urgency.necessity}`);

  console.log(`\n  ── Factor Score Breakdown ──`);
  logFactorBreakdown("Trust", diag.trust);
  logFactorBreakdown("Price", diag.price);
  logFactorBreakdown("Clarity", diag.clarity);
  logFactorBreakdown("Audience Fit", diag.audienceFit);
  logFactorBreakdown("Urgency", diag.urgency);

  console.log(`\n  ── Derived Product Factors ──`);
  const pf = diag.derivedProductFactors;
  console.log(`    Price Level:    ${pf.priceLevel}`);
  console.log(`    Trust Level:    ${pf.trustLevel}`);
  console.log(`    Clarity Level:  ${pf.clarityLevel}`);
  console.log(`    Audience Fit:   ${pf.audienceFit}`);
  console.log(`    Urgency:        ${pf.urgency}`);

  // Feed derived factors into existing simulation pipeline
  const sim = simulateMarket(pf, 1000);
  logSimulationResult(diag.label, pf, sim);

  const rec = generateStrategicRecommendation(sim);
  logRecommendation(rec);

  const sensitivity = analyzeSensitivity(pf, sim.conversionRate, 1000);
  logSensitivity(sensitivity);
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

// Scenario 4 — Diagnostic-Driven
// A new Nigerian skincare brand. Honest founder answers feed the diagnostic.
// Expected: Some weaknesses surface (trust is new, limited testing), moderate outcome.
console.log("\n╔════════════════════════════════════════════════════════════════╗");
console.log("║     Theand — Diagnostic Engine Layer — Test Suite            ║");
console.log("║     Founder Answers → ProductFactors → Simulation            ║");
console.log("╚════════════════════════════════════════════════════════════════╝");

const diagnosticExample: DiagnosticInput = {
  label: "Scenario 4: Nigerian Skincare Brand (Diagnostic-Driven)",

  trust: {
    verifiedTestimonials: 5,       // A few early customers gave reviews
    hasSecurePayment: true,        // Using Paystack
    hasRefundPolicy: true,         // 7-day return policy stated
    brandMaturity: "new",          // Brand is less than 1 year old
    firstTimeBuyerConfidence: 6,   // Founder estimates cautious buyers feel 6/10 confident
  },

  price: {
    competitorComparison: "similar",           // Priced comparably to competitors
    audiencePriceSensitivity: "high",          // Target market is price-conscious
    hasFlexiblePayment: false,                 // No installment option yet
  },

  clarity: {
    hasClearValueProposition: true,    // "Clears dark spots in 4 weeks or your money back"
    hasClearPricing: true,             // Price shown on product page
    hasClearDeliveryInfo: false,       // Delivery times not stated clearly
    usesJargon: false,                 // Plain language used
  },

  audienceFit: {
    hasBeenTestedWithRealUsers: false,  // No formal user testing done
    hasDemandEvidence: true,            // 30+ people have asked for the product via DMs
    problemUrgency: "moderate",         // Dark spots are bothersome but not medically urgent
  },

  urgency: {
    solvesUrgentPain: false,            // Desired result, not emergency
    isSeasonal: false,                  // Year-round product
    necessity: "discretionary",         // Skincare is a want, not a survival need
  },
};

runDiagnosticScenario(diagnosticExample);

console.log(`\n${"─".repeat(64)}`);
console.log("  Engine: Theand Decision Engine v0 (Revised)");
console.log("  Layers: Probability Engine + Diagnostic Engine");
console.log("  Status: All scenarios complete");
console.log(`${"─".repeat(64)}\n`);
