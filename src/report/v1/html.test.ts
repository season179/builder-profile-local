import { describe, expect, it } from "vitest";
import { DIMENSION_LABELS } from "../../constants.js";
import type { Metrics } from "../../metrics/types.js";
import type { Narrative } from "../../narrative/types.js";
import { escapeHtml } from "../shared/escape.js";
import { renderHtml } from "./html.js";

const XSS_PROJECT = '<img src=x onerror=alert(1)>';
const XSS_CRASHOUT = 'THIS <script>steal()</script> IS BROKEN';

function buildMetrics(): Metrics {
  return {
    generatedAt: Date.parse("2026-06-05T10:00:00Z"),
    range: { start: Date.parse("2026-01-01T00:00:00Z"), end: Date.parse("2026-06-05T00:00:00Z"), days: 156 },
    totals: {
      sessions: 412, claudeSessions: 380, codexSessions: 32, projects: 9,
      prompts: 5210, toolCalls: 18400, editCalls: 3120, thinkingBlocks: 980,
      outputTokens: 7_400_000, filesFailed: 3,
    },
    models: [
      { label: "claude-opus-4", sessions: 240, share: 0.58 },
      { label: "claude-sonnet-4 Fast", sessions: 120, share: 0.29 },
      { label: "gpt-5-codex", sessions: 52, share: 0.13 },
    ],
    chronotype: { id: "evening", label: "Evening builder", peakHour: 21, hours: hours24() },
    weekday: { busiest: "Wednesday", counts: [12, 60, 58, 71, 55, 40, 18] },
    planMode: { openedRate: 0.34, hadRate: 0.52, denom: 380 },
    promptLength: { median: 7, underShortShare: 0.64, shortWords: 3330, total: 5210 },
    parallel: { max: 4, projects: [XSS_PROJECT, "indx", "brutal"] },
    politeness: { thanks: 188, politeShare: 0.41 },
    steering: { interrupts: 92, redirectShare: 0.22 },
    longestSession: { ms: 1000 * 60 * 60 * 4 + 1000 * 60 * 12, project: XSS_PROJECT, source: "claude" },
    goToPhrase: { phrase: "make it work", count: 64, sessions: 40 },
    crashOut: { text: XSS_CRASHOUT, ts: Date.parse("2026-03-02T22:00:00Z") },
    cryptic: { text: "the thing with the thing", ts: Date.parse("2026-04-01T03:00:00Z") },
    topProjects: [
      { project: XSS_PROJECT, sessions: 120 },
      { project: "prova", sessions: 80 },
    ],
    dimensions: { steering: 72, execution: 88, engineering: 64, product: 55, planning: 90 },
    archetype: { id: "architect", name: "The Architect", blurb: "You plan first." },
  };
}

function hours24(): number[] {
  return Array.from({ length: 24 }, (_, i) => (i === 21 ? 90 : Math.max(1, 24 - Math.abs(21 - i))));
}

function buildNarrative(): Narrative {
  return {
    archetypeTitle: "The Architect",
    summary: "You plan before you build and codify decisions as you go.",
    decisionPatterns: ["Opens plan mode often", "Steers agents early", "Tests in the same slice"],
    growthEdge: ["Try parallelizing reviews", "Shorten the plan loop"],
    source: "template",
  };
}

describe("renderHtml", () => {
  it("returns a full HTML document", () => {
    const html = renderHtml(buildMetrics(), buildNarrative());
    expect(html.startsWith("<!doctype html")).toBe(true);
    expect(html).toContain("<html lang=\"en\">");
    expect(html).toContain("</html>");
    expect(html).toContain("</body>");
  });

  it("includes the archetype name and every dimension label", () => {
    const html = renderHtml(buildMetrics(), buildNarrative());
    expect(html).toContain("The Architect");
    for (const label of Object.values(DIMENSION_LABELS)) {
      expect(html).toContain(label);
    }
  });

  it("escapes malicious project names so no raw HTML is injected", () => {
    const html = renderHtml(buildMetrics(), buildNarrative());
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img src=x onerror=alert(1)>");
  });

  it("escapes a crash-out prompt containing a script tag", () => {
    const html = renderHtml(buildMetrics(), buildNarrative());
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>steal()</script>");
  });

  it("states the privacy guarantee in the footer", () => {
    const html = renderHtml(buildMetrics(), buildNarrative());
    expect(html).toContain("Computed locally from your own transcripts. Nothing was sent to Y Combinator.");
    expect(html).toContain("rule-based template");
  });

  it("renders a tasteful dash when optional moments are null", () => {
    const m = { ...buildMetrics(), longestSession: null, goToPhrase: null, crashOut: null, cryptic: null };
    const html = renderHtml(m, buildNarrative());
    expect(html).not.toContain("Crash-out moment");
    expect(html).not.toContain("Go-to phrase");
    expect(html).not.toContain("Longest session");
  });

  it("produces a well-formed, script-free document with balanced tags", () => {
    const html = renderHtml(buildMetrics(), buildNarrative());
    const count = (re: RegExp): number => (html.match(re) ?? []).length;
    expect(count(/<html/g)).toBe(1);
    expect(count(/<\/html>/g)).toBe(1);
    expect(count(/<body/g)).toBe(count(/<\/body>/g));
    expect(count(/<svg/g)).toBe(count(/<\/svg>/g));
    // Zero scripts: the payload's "<script>" is escaped to "&lt;script&gt;".
    expect(html).not.toContain("<script");
    expect(html.length).toBeGreaterThan(2000);
  });
});

describe("escapeHtml", () => {
  it("escapes ampersand before angle brackets without double-escaping", () => {
    expect(escapeHtml("<a> & </a>")).toBe("&lt;a&gt; &amp; &lt;/a&gt;");
  });

  it("escapes quotes and apostrophes", () => {
    expect(escapeHtml("\"x\" 'y'")).toBe("&quot;x&quot; &#39;y&#39;");
  });
});
