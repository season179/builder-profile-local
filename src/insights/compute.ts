/**
 * Run every rule, drop nulls, rank, cap, and synthesize a grounded headline.
 * Pure: deterministic for a given Metrics, no I/O.
 */

import type { Metrics } from "../metrics/types.js";
import { RULES } from "./rules.js";
import type { Insight, InsightPriority, InsightReport } from "./types.js";

/** Max insights surfaced — enough to be useful, few enough to act on. */
const MAX_INSIGHTS = 8;

const PRIORITY_RANK: Readonly<Record<InsightPriority, number>> = { high: 0, medium: 1, low: 2 };

/**
 * Build the ranked coaching report. Insights sort high→medium→low; within a
 * priority, rule registration order is the stable tiebreak. Capped at 8.
 */
export function buildInsightReport(m: Metrics): InsightReport {
  const fired = RULES.map((rule) => rule(m)).filter((x): x is Insight => x !== null);
  const ranked = [...fired].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  const insights = ranked.slice(0, MAX_INSIGHTS);
  return { headline: synthesizeHeadline(insights), insights };
}

/** One line naming the single biggest opportunity, grounded in a number. */
function synthesizeHeadline(insights: readonly Insight[]): string {
  if (insights.length === 0) return "No signal yet — run a few more sessions and check back.";
  const top = insights.find((i) => i.tone === "improve") ?? insights[0]!;
  return `Biggest opportunity: ${top.title.toLowerCase()} — ${top.observation}`;
}
