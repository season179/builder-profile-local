import { DIMENSION_LABELS, type DimensionId } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import type { Narrative } from "./types.js";

/** Round a 0–1 fraction to a whole-number percentage. */
function pct(fraction: number): number {
  return Math.round(fraction * 100);
}

/** "a" / "an" by the first letter of the following word. */
function article(word: string): string {
  return /^[aeiou]/i.test(word.trim()) ? "an" : "a";
}

/** 24h hour index → "8am" / "11pm". */
function hour12(h: number): string {
  const norm = ((h % 24) + 24) % 24;
  const period = norm < 12 ? "am" : "pm";
  const display = norm % 12 === 0 ? 12 : norm % 12;
  return `${display}${period}`;
}

/** The model the user leans on most, with its session share. */
function topModel(metrics: Metrics): { label: string; share: number } | null {
  const top = metrics.models[0];
  return top ? { label: top.label, share: top.share } : null;
}

/** 2–3 sentences: archetype blurb + model lean + chronotype + plan-mode + brevity. */
function buildSummary(metrics: Metrics): string {
  const parts: string[] = [metrics.archetype.blurb];
  const model = topModel(metrics);
  const chrono = metrics.chronotype.label.toLowerCase();
  const peak = hour12(metrics.chronotype.peakHour);
  if (model) {
    parts.push(
      `You run ${pct(model.share)}% of your sessions on ${model.label}, mostly as ${article(chrono)} ${chrono} (peak around ${peak}).`,
    );
  } else {
    parts.push(`You work mostly as ${article(chrono)} ${chrono}, peaking around ${peak}.`);
  }
  const planRate = pct(metrics.planMode.hadRate);
  const brevity = pct(metrics.promptLength.underShortShare);
  parts.push(
    `Plan mode shows up in ${planRate}% of your Claude sessions, and ${brevity}% of your prompts come in under ${metrics.promptLength.shortWords} words — you keep instructions tight.`,
  );
  return parts.join(" ");
}

/** Candidate decision-pattern bullet with a strength score for ranking. */
interface Signal {
  readonly score: number;
  readonly text: string;
}

/** Build ranked candidate signals from the strongest metrics. */
function collectSignals(metrics: Metrics): Signal[] {
  const out: Signal[] = [];
  const redirect = pct(metrics.steering.redirectShare);
  out.push({
    score: metrics.steering.redirectShare,
    text: `You steer hard — you interrupt and redirect in ${redirect}% of your turns (${metrics.steering.interrupts} interrupts in range).`,
  });
  out.push({
    score: metrics.planMode.openedRate,
    text: `You front-load thinking: ${pct(metrics.planMode.openedRate)}% of Claude sessions open straight in plan mode.`,
  });
  out.push({
    score: metrics.promptLength.underShortShare,
    text: `You write lean prompts — median ${metrics.promptLength.median} words, ${pct(metrics.promptLength.underShortShare)}% of them under ${metrics.promptLength.shortWords}.`,
  });
  out.push({
    score: Math.min(metrics.parallel.max / 4, 1),
    text: `You parallelize: up to ${metrics.parallel.max} projects in flight at once.`,
  });
  out.push({
    score: metrics.politeness.politeShare,
    text: `You stay collegial with your tools — ${pct(metrics.politeness.politeShare)}% of prompts say please or thanks.`,
  });
  out.push({
    score: editIntensity(metrics),
    text: `You build by editing, not asking — ~${metrics.totals.editCalls} file-editing tool calls across ${metrics.totals.sessions} sessions.`,
  });
  return out;
}

/** 0–1 proxy for how edit-heavy the work is (edits per session, capped). */
function editIntensity(metrics: Metrics): number {
  if (metrics.totals.sessions === 0) return 0;
  return Math.min(metrics.totals.editCalls / metrics.totals.sessions / 10, 1);
}

/** Exactly 3 decision-pattern bullets, strongest signals first. */
function buildDecisionPatterns(metrics: Metrics): string[] {
  return collectSignals(metrics)
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.text);
}

/** Up to 2 weakest dimensions (lowest scores first). */
function weakestDimensions(metrics: Metrics): DimensionId[] {
  return (Object.keys(metrics.dimensions) as DimensionId[])
    .slice()
    .sort((a, b) => metrics.dimensions[a] - metrics.dimensions[b])
    .slice(0, 2);
}

/** A concrete, dimension-specific growth suggestion. */
function growthFor(dimension: DimensionId, score: number): string {
  const label = DIMENSION_LABELS[dimension];
  const suggestions: Record<DimensionId, string> = {
    steering: `${label} (${score}/100): catch drift earlier — interrupt and re-spec the moment an agent heads the wrong way, rather than letting it finish.`,
    execution: `${label} (${score}/100): close more loops — let agents run tools to completion and ship a working slice before refining.`,
    engineering: `${label} (${score}/100): lean harder on tests and review passes so quality is enforced, not hoped for.`,
    product: `${label} (${score}/100): frame more prompts around the user outcome, not the implementation step.`,
    planning: `${label} (${score}/100): open in plan mode and write the "done" criterion before the first edit, more often.`,
  };
  return suggestions[dimension];
}

/** 2–3 growth suggestions derived from the weakest dimensions. */
function buildGrowthEdge(metrics: Metrics): string[] {
  const weak = weakestDimensions(metrics);
  const out = weak.map((d) => growthFor(d, metrics.dimensions[d]));
  out.push(
    "Keep a short DECISIONS log so locked choices stop getting re-litigated mid-build.",
  );
  return out.slice(0, 3);
}

/**
 * Deterministic, network-free narrative built entirely from aggregate metrics.
 * Every sentence is filled with real numbers — no generic filler.
 */
export function buildTemplateNarrative(metrics: Metrics): Narrative {
  return {
    archetypeTitle: metrics.archetype.name,
    summary: buildSummary(metrics),
    decisionPatterns: buildDecisionPatterns(metrics),
    growthEdge: buildGrowthEdge(metrics),
    source: "template",
  };
}
