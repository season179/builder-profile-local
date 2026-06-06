import { ARCHETYPE_BY_DIM, DEFAULT_ARCHETYPE, DIMENSIONS, type DimensionId } from "../constants.js";

/** Pre-normalized signals fed into the dimension formulas. Shares are 0–1. */
export interface DimInput {
  readonly redirectShare: number;
  readonly planOpenedRate: number;
  readonly planHadRate: number;
  readonly editsPerSession: number;
  readonly toolsPerSession: number;
  readonly thinkingPerSession: number;
  readonly parallelMax: number;
  readonly productShare: number;
}

/** value/target → 0..100+ (uncapped; target maps to 100). */
const target = (value: number, t: number): number => (t <= 0 ? 0 : (value / t) * 100);

/**
 * Raw, UNCAPPED tendency per dimension. Each is a documented blend of
 * normalized signals where "100" means a notably high level of that behavior.
 * Uncapped so a power user who maxes every absolute bar still has a relative
 * ordering — which is what selects the archetype.
 */
function rawScores(d: DimInput): Record<DimensionId, number> {
  return {
    // Steering: how often you interrupt/redirect mid-task.
    steering: target(d.redirectShare, 0.35),
    // Execution: raw throughput — edits, tool calls, and parallel agents.
    execution:
      target(d.editsPerSession, 8) * 0.45 +
      target(d.toolsPerSession, 18) * 0.3 +
      target(d.parallelMax, 4) * 0.25,
    // Engineering: deliberation + plan rigor + edit density.
    engineering:
      target(d.thinkingPerSession, 3) * 0.4 +
      d.planHadRate * 100 * 0.3 +
      target(Math.min(d.editsPerSession, 10), 10) * 0.3,
    // Product instinct: share of prompts mentioning users/ship/UX/outcomes.
    product: target(d.productShare, 0.15),
    // Planning: opening in plan mode, ever planning, and thinking before acting.
    planning:
      d.planOpenedRate * 100 * 0.6 + d.planHadRate * 100 * 0.2 + target(d.thinkingPerSession, 4) * 0.2,
  };
}

/**
 * Display scores (0–100): each dimension relative to the user's own strongest.
 * The radar shows SHAPE — what you over-index on — not an absolute grade, so it
 * stays informative for both power users and light users.
 */
export function scoreDimensions(d: DimInput): Record<DimensionId, number> {
  const raw = rawScores(d);
  const max = Math.max(...DIMENSIONS.map((k) => raw[k]), 1e-9);
  const out = {} as Record<DimensionId, number>;
  for (const k of DIMENSIONS) out[k] = Math.max(0, Math.min(100, Math.round((raw[k] / max) * 100)));
  return out;
}

/** Archetype keyed on the user's single strongest dimension — always resolves. */
export function chooseArchetype(d: DimInput): { id: string; name: string; blurb: string } {
  const raw = rawScores(d);
  const ranked = [...DIMENSIONS].sort((a, b) => raw[b] - raw[a]);
  const top = ranked[0]!;
  if (raw[top] <= 0) return { ...DEFAULT_ARCHETYPE };
  return { ...ARCHETYPE_BY_DIM[top] };
}
