/** Qualitative profile text. Produced by the user's own sub, or rule-based templates. */
export interface Narrative {
  /** Archetype title — may echo or refine Metrics.archetype.name. */
  readonly archetypeTitle: string;
  /** 2–3 sentence overview of how this person builds. */
  readonly summary: string;
  /** Signature moves — 3 short bullets grounded in the metrics. */
  readonly decisionPatterns: readonly string[];
  /** 2–3 specific, actionable things to try next. */
  readonly growthEdge: readonly string[];
  /** Where the prose came from. "template" = no LLM / no network. */
  readonly source: "claude" | "codex" | "template";
}
