/** Shared rule helpers, thresholds, and the Rule type. No I/O. */
import { DIMENSIONS, type DimensionId } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import type { Insight } from "./types.js";

/** A rule is a pure verdict over the metrics. */
export type Rule = (m: Metrics) => Insight | null;

/** Round a 0–1 fraction to a whole-percent string, e.g. 0.04 → "4%". */
export const pct = (frac: number): string => `${Math.round(frac * 100)}%`;

export const PLAN_GAP_MAX = 0.1;
export const PROMPT_MEDIAN_HIGH = 20;
export const SHORT_SHARE_HIGH = 0.2;
export const REDIRECT_HIGH = 0.15;
export const REDIRECT_LOW = 0.05;
export const MODEL_DOMINANT = 0.6;
export const PARALLEL_STRONG = 4;
export const PARALLEL_WEAK = 1;
export const LOW_THINK_PER_SESSION = 0.5;
export const POLITE_THANKS_MIN = 3;
export const GOTO_LOW_SIGNAL_RE = /\b(continue|carry on|keep going|go|ok|okay|yes|yep|next|do it)\b/i;

/** dims sorted strongest → weakest; ties broken by stable DIMENSIONS order. */
export function rankDimensions(
  dims: Readonly<Record<DimensionId, number>>,
): readonly { readonly id: DimensionId; readonly score: number }[] {
  return DIMENSIONS.map((id) => ({ id, score: dims[id] })).sort((a, b) => b.score - a.score);
}
