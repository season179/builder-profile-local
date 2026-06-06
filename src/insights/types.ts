/** "How to improve" engine output. Deterministic, grounded in real metrics. */

export type InsightPriority = "high" | "medium" | "low";
/** improve = a gap to close · strength = reinforce what works · fun = personality. */
export type InsightTone = "improve" | "strength" | "fun";

/** A concrete before/after prompt example. */
export interface PromptRewrite {
  /** A representative weak prompt (may be one of the user's own surfaced prompts). */
  readonly before: string;
  /** The improved rewrite. */
  readonly after: string;
  /** One line on why the rewrite is better. */
  readonly why: string;
}

/** A single coaching insight tied to a measured signal. */
export interface Insight {
  readonly id: string;
  /** Short headline (≤ ~6 words). */
  readonly title: string;
  /** What the data shows — MUST cite a real number from the metrics. */
  readonly observation: string;
  /** What to do about it. */
  readonly recommendation: string;
  readonly priority: InsightPriority;
  readonly tone: InsightTone;
  /** Optional before/after prompt example. */
  readonly rewrite?: PromptRewrite;
  /** Optional reusable prompt template the user can copy. */
  readonly promptTemplate?: string;
}

/** Ranked set + a one-line headline summarizing the top opportunity. */
export interface InsightReport {
  readonly headline: string;
  readonly insights: readonly Insight[];
}
