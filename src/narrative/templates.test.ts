import { describe, expect, it } from "vitest";
import { DIMENSIONS } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import { buildTemplateNarrative } from "./templates.js";

/** A minimal but complete Metrics object for the pure template fn. */
function fixtureMetrics(): Metrics {
  return {
    generatedAt: 1_700_000_000_000,
    range: { start: 1_699_000_000_000, end: 1_700_000_000_000, days: 30 },
    totals: {
      sessions: 120,
      claudeSessions: 90,
      codexSessions: 30,
      projects: 7,
      prompts: 940,
      toolCalls: 5_300,
      editCalls: 1_280,
      thinkingBlocks: 410,
      outputTokens: 2_100_000,
      filesFailed: 2,
    },
    models: [
      { label: "claude-opus-4-8", sessions: 70, share: 0.58 },
      { label: "claude-sonnet-4-6", sessions: 35, share: 0.29 },
    ],
    chronotype: { id: "evening", label: "Evening builder", peakHour: 21, hours: new Array(24).fill(5) },
    weekday: { busiest: "Tuesday", counts: [10, 30, 35, 28, 25, 20, 8] },
    planMode: { openedRate: 0.42, hadRate: 0.61, denom: 90 },
    promptLength: { median: 14, underShortShare: 0.47, shortWords: 10, total: 940 },
    parallel: { max: 3, projects: ["indx", "brutal", "gripe"] },
    politeness: { thanks: 88, politeShare: 0.12 },
    steering: { interrupts: 64, redirectShare: 0.18 },
    longestSession: { ms: 9_000_000, project: "indx", source: "claude" },
    goToPhrase: { phrase: "make it work", count: 22, sessions: 14 },
    crashOut: { text: "WHY IS THIS STILL BROKEN", ts: 1_699_500_000_000 },
    cryptic: { text: "the thing", ts: 1_699_400_000_000 },
    topProjects: [{ project: "indx", sessions: 40 }],
    dimensions: { steering: 72, execution: 81, engineering: 55, product: 48, planning: 66 },
    archetype: {
      id: "velocity-machine",
      name: "The Velocity Machine",
      blurb: "You ship. Many tools, many agents, fast loops — output is the point.",
    },
  };
}

describe("buildTemplateNarrative", () => {
  const metrics = fixtureMetrics();
  const narrative = buildTemplateNarrative(metrics);

  it("echoes the archetype name as the title", () => {
    expect(narrative.archetypeTitle).toBe("The Velocity Machine");
  });

  it("marks the source as template (no network)", () => {
    expect(narrative.source).toBe("template");
  });

  it("returns exactly 3 decision patterns", () => {
    expect(narrative.decisionPatterns).toHaveLength(3);
  });

  it("returns 2 or 3 growth-edge suggestions", () => {
    expect(narrative.growthEdge.length).toBeGreaterThanOrEqual(2);
    expect(narrative.growthEdge.length).toBeLessThanOrEqual(3);
  });

  it("weaves a real number from the metrics into the summary", () => {
    // 0.58 model share → 58%, and peak hour 21 both come straight from metrics.
    expect(narrative.summary).toContain("58%");
    expect(narrative.summary).toContain("21");
  });

  it("derives growth edge from the weakest dimensions", () => {
    // product (48) and engineering (55) are the two lowest dimensions.
    const joined = narrative.growthEdge.join(" ");
    expect(joined).toContain("Product instinct");
    expect(joined).toContain("Engineering");
  });

  it("covers every dimension id in DIMENSION ordering assumptions", () => {
    // Guard: fixture must score all dimensions so weakest-selection is valid.
    for (const d of DIMENSIONS) expect(metrics.dimensions[d]).toBeTypeOf("number");
  });
});
