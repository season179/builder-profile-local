import { describe, expect, it } from "vitest";
import { DIMENSIONS, type DimensionId } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import { buildInsightReport } from "./compute.js";
import { planModeRule } from "./rules.js";
import { pct } from "./rules-util.js";

const ALL_DIMS = (v: number): Record<DimensionId, number> =>
  Object.fromEntries(DIMENSIONS.map((d) => [d, v])) as Record<DimensionId, number>;

/** Minimal valid Metrics; override only the fields a test cares about. */
function makeMetrics(over: Partial<Metrics>): Metrics {
  const base: Metrics = {
    generatedAt: 0,
    range: { start: 0, end: 0, days: 30 },
    totals: {
      sessions: 100, claudeSessions: 100, codexSessions: 0, projects: 5, prompts: 800,
      toolCalls: 2000, editCalls: 600, thinkingBlocks: 50, outputTokens: 0, filesFailed: 0,
    },
    models: [{ label: "Sonnet", sessions: 50, share: 0.5 }],
    chronotype: { id: "night-owl", label: "Night owl", peakHour: 23, hours: Array(24).fill(0) },
    weekday: { busiest: "Tuesday", counts: Array(7).fill(0) },
    planMode: { openedRate: 0.5, hadRate: 0.6, denom: 100 },
    promptLength: { median: 12, underShortShare: 0.1, shortWords: 10, total: 800 },
    parallel: { max: 2, projects: ["a", "b"] },
    politeness: { thanks: 0, politeShare: 0 },
    steering: { interrupts: 8, redirectShare: 0.08 },
    longestSession: null,
    goToPhrase: null,
    crashOut: null,
    cryptic: null,
    topProjects: [],
    dimensions: ALL_DIMS(50),
    archetype: { id: "craftsman", name: "The Craftsman", blurb: "x" },
  };
  return { ...base, ...over };
}

/** Plans rarely, one dominant model, terse-split prompts, serial, low thinking. */
const POWER_USER = makeMetrics({
  totals: {
    sessions: 200, claudeSessions: 200, codexSessions: 0, projects: 9, prompts: 3000,
    toolCalls: 9000, editCalls: 3000, thinkingBlocks: 10, outputTokens: 0, filesFailed: 0,
  },
  models: [
    { label: "Sonnet", sessions: 150, share: 0.75 },
    { label: "Haiku", sessions: 50, share: 0.25 },
  ],
  planMode: { openedRate: 0.04, hadRate: 0.05, denom: 200 },
  promptLength: { median: 24, underShortShare: 0.35, shortWords: 10, total: 3000 },
  parallel: { max: 1, projects: ["solo"] },
  steering: { interrupts: 80, redirectShare: 0.22 },
  goToPhrase: { phrase: "continue", count: 42, sessions: 30 },
  dimensions: { ...ALL_DIMS(40), execution: 100, planning: 12 },
});

/** Healthy spread: plans often, parallelizes, rarely redirects, polite. */
const BALANCED = makeMetrics({
  planMode: { openedRate: 0.45, hadRate: 0.7, denom: 100 },
  promptLength: { median: 14, underShortShare: 0.12, shortWords: 10, total: 800 },
  parallel: { max: 6, projects: ["indx", "brutal", "prova"] },
  politeness: { thanks: 12, politeShare: 0.1 },
  steering: { interrupts: 3, redirectShare: 0.03 },
  goToPhrase: { phrase: "make it prettier", count: 9, sessions: 7 },
  dimensions: { ...ALL_DIMS(60), engineering: 100, planning: 95 },
});

const hasDigit = (s: string): boolean => /\d/.test(s);

describe("planModeRule", () => {
  it("fires for the power user and cites the real percentage", () => {
    const insight = planModeRule(POWER_USER);
    expect(insight).not.toBeNull();
    expect(insight!.priority).toBe("high");
    expect(insight!.observation).toContain("4%"); // literal: openedRate 0.04 → "4%"
    expect(insight!.observation).toContain(pct(POWER_USER.planMode.openedRate));
  });

  it("skips a user who plans often", () => {
    expect(planModeRule(BALANCED)).toBeNull();
  });
});

describe("buildInsightReport", () => {
  it("caps at 8 insights, sorted high-priority first", () => {
    const report = buildInsightReport(POWER_USER);
    expect(report.insights.length).toBeLessThanOrEqual(8);
    expect(report.insights[0]!.priority).toBe("high");
    const ranks = report.insights.map((i) => ({ high: 0, medium: 1, low: 2 })[i.priority]);
    for (let k = 1; k < ranks.length; k++) expect(ranks[k]!).toBeGreaterThanOrEqual(ranks[k - 1]!);
  });

  it("synthesizes a non-empty, number-grounded headline", () => {
    const report = buildInsightReport(POWER_USER);
    expect(report.headline.length).toBeGreaterThan(0);
    expect(hasDigit(report.headline)).toBe(true);
    expect(report.headline.toLowerCase()).toContain("plan"); // names the top improve insight
  });

  it("grounds every insight's observation in at least one digit", () => {
    for (const report of [buildInsightReport(POWER_USER), buildInsightReport(BALANCED)]) {
      for (const insight of report.insights) {
        expect(hasDigit(insight.observation), `${insight.id}: ${insight.observation}`).toBe(true);
      }
    }
  });

  it("surfaces a strength for high parallel.max on the balanced user", () => {
    const report = buildInsightReport(BALANCED);
    const strength = report.insights.find((i) => i.id === "parallel-strong");
    expect(strength).toBeDefined();
    expect(strength!.tone).toBe("strength");
    expect(strength!.observation).toContain("6");
  });
});
