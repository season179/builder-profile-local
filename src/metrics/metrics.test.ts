import { describe, expect, it } from "vitest";
import { GOTO_MAX_WORDS } from "../constants.js";
import type { SessionSummary } from "../parse/types.js";
import { Aggregator } from "./aggregate.js";
import { chooseArchetype, scoreDimensions, type DimInput } from "./dimensions.js";
import { isPhraseCandidate, looksLikePastedCode, normPhrase, typoScore } from "./text.js";

describe("looksLikePastedCode", () => {
  it("treats a plain human sentence as not code", () => {
    expect(looksLikePastedCode("make the header sticky and add a shadow")).toBe(false);
  });
  it("flags a JSON error payload", () => {
    expect(looksLikePastedCode('it returned {"type": "error", "code": 401}')).toBe(true);
  });
  it("flags a filesystem path", () => {
    expect(looksLikePastedCode("/Users/jason/Desktop/capture-2026-05-21.pdf")).toBe(true);
  });
  it("flags an all-caps rant as NOT code (so crash-outs survive)", () => {
    expect(looksLikePastedCode("I LITERALLY SAID DONT TOUCH THAT FILE")).toBe(false);
  });
});

describe("isPhraseCandidate", () => {
  it("rejects pure-numeric noise like '1'", () => {
    expect(isPhraseCandidate(normPhrase("1"), 1, GOTO_MAX_WORDS)).toBe(false);
  });
  it("rejects low-signal continuations like 'continue'", () => {
    expect(isPhraseCandidate(normPhrase("continue"), 1, GOTO_MAX_WORDS)).toBe(false);
  });
  it("accepts a real short phrase", () => {
    expect(isPhraseCandidate(normPhrase("make it prettier"), 3, GOTO_MAX_WORDS)).toBe(true);
  });
});

describe("typoScore", () => {
  it("scores a typo-laden prompt above a clean one", () => {
    expect(typoScore("make teh thing wrok plz")).toBeGreaterThan(
      typoScore("make the thing work please"),
    );
  });
});

describe("dimensions", () => {
  const base: DimInput = {
    redirectShare: 0,
    planOpenedRate: 0,
    planHadRate: 0,
    editsPerSession: 0,
    toolsPerSession: 0,
    thinkingPerSession: 0,
    parallelMax: 0,
    productShare: 0,
  };

  it("normalizes the strongest dimension to 100 (relative shape)", () => {
    const dims = scoreDimensions({ ...base, editsPerSession: 20, toolsPerSession: 40, parallelMax: 8 });
    expect(Math.max(...Object.values(dims))).toBe(100);
  });

  it("keys archetype on the strongest dimension — execution → Velocity Machine", () => {
    const a = chooseArchetype({ ...base, editsPerSession: 30, toolsPerSession: 60, parallelMax: 10 });
    expect(a.id).toBe("velocity-machine");
  });

  it("engineering-led → Craftsman", () => {
    const a = chooseArchetype({ ...base, thinkingPerSession: 20, planHadRate: 0.4 });
    expect(a.id).toBe("craftsman");
  });

  it("no signal → Generalist", () => {
    expect(chooseArchetype(base).id).toBe("generalist");
  });
});

describe("Aggregator", () => {
  const session = (over: Partial<SessionSummary>): SessionSummary => ({
    source: "claude",
    sessionId: "s",
    project: "demo",
    cwd: "/x/demo",
    start: 1_000,
    end: 2_000,
    models: { "claude-opus-4-8": 1 },
    userPromptCount: 0,
    toolCalls: 0,
    editCalls: 0,
    thinkingBlocks: 0,
    outputTokens: 0,
    openedInPlanMode: false,
    hadPlanMode: false,
    sidechain: false,
    interrupts: 0,
    prompts: [],
    ...over,
  });

  it("excludes a pasted error from crash-out but keeps a real rant", () => {
    const agg = new Aggregator();
    agg.add(
      session({
        sessionId: "a",
        prompts: [
          { text: 'ERROR: API 401 {"type": "authentication_error"} happened again', ts: 1_000 },
          { text: "STOP CHANGING THE LAYOUT I ASKED YOU NOT TO DO THAT", ts: 2_000 },
        ],
        userPromptCount: 2,
      }),
    );
    const m = agg.finalize(0, 0);
    expect(m.crashOut?.text).toContain("STOP CHANGING THE LAYOUT");
  });

  it("tallies a repeated go-to phrase across sessions", () => {
    const agg = new Aggregator();
    for (const id of ["a", "b", "c"]) {
      agg.add(session({ sessionId: id, prompts: [{ text: "make it prettier", ts: 1_000 }], userPromptCount: 1 }));
    }
    const m = agg.finalize(0, 0);
    expect(m.goToPhrase?.phrase).toBe("make it prettier");
    expect(m.goToPhrase?.count).toBe(3);
    expect(m.goToPhrase?.sessions).toBe(3);
  });

  it("computes plan-mode and redirect rates over claude sessions", () => {
    const agg = new Aggregator();
    agg.add(session({ sessionId: "a", hadPlanMode: true, openedInPlanMode: true, userPromptCount: 4, prompts: [{ text: "go", ts: 1 }], interrupts: 1 }));
    agg.add(session({ sessionId: "b" }));
    const m = agg.finalize(0, 0);
    expect(m.planMode.denom).toBe(2);
    expect(m.planMode.hadRate).toBe(0.5);
    expect(m.steering.interrupts).toBe(1);
  });
});
