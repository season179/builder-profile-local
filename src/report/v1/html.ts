/** Render computed Metrics + Narrative into one self-contained HTML document.
 *  PURE: no fs, no network, no Date.now — `generatedAt` comes from metrics. */

import { DIMENSION_LABELS, SHORT_WORDS } from "../../constants.js";
import type { Metrics } from "../../metrics/types.js";
import type { Narrative } from "../../narrative/types.js";
import { hourHistogram, modelBars, radarChart, weekdayChart } from "../shared/charts.js";
import { escapeHtml } from "../shared/escape.js";
import { formatCount, formatDate, formatDuration, formatHour, formatShare } from "../shared/format.js";
import { REPORT_CSS } from "./styles.js";

const EMPTY = "—";
const STRAIGHT_TO_POINT = 0.5;

/** Build the full `<!doctype html>` report string. */
export function renderHtml(metrics: Metrics, narrative: Narrative): string {
  const title = escapeHtml(narrative.archetypeTitle || metrics.archetype.name);
  const body = `<div class="wrap">${header(metrics, narrative)}`
    + `<div class="grid">${cards(metrics, narrative)}</div>`
    + `${footer(metrics, narrative)}</div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />`
    + `<meta name="viewport" content="width=device-width, initial-scale=1" />`
    + `<title>${title} — Builder Profile</title><style>${REPORT_CSS}</style>`
    + `</head><body>${body}</body></html>`;
}

function header(metrics: Metrics, narrative: Narrative): string {
  const name = escapeHtml(narrative.archetypeTitle || metrics.archetype.name);
  const summary = escapeHtml(narrative.summary || metrics.archetype.blurb);
  return `<header class="header"><p class="eyebrow">Your Builder Profile</p>`
    + `<h1 class="archetype">${name}</h1><p class="summary">${summary}</p></header>`;
}

function cards(m: Metrics, n: Narrative): string {
  return [
    dimensionsCard(m),
    modelsCard(m),
    chronotypeCard(m),
    weekdayCard(m),
    planModeCard(m),
    promptLengthCard(m),
    parallelCard(m),
    politenessCard(m),
    steeringCard(m),
    longestSessionCard(m),
    goToPhraseCard(m),
    crashOutCard(m),
    crypticCard(m),
    topProjectsCard(m),
    decisionPatternsCard(n),
    growthEdgeCard(n),
    totalsCard(m),
  ].filter((c) => c.length > 0).join("");
}

function card(heading: string, inner: string, extra = ""): string {
  const cls = extra ? `card ${extra}` : "card";
  return `<section class="${cls}"><h2>${escapeHtml(heading)}</h2>${inner}</section>`;
}

function statBlock(value: string, sub: string): string {
  return `<div class="stat">${escapeHtml(value)}</div><div class="stat-sub">${escapeHtml(sub)}</div>`;
}

function dimensionsCard(m: Metrics): string {
  const list = (Object.keys(DIMENSION_LABELS) as (keyof typeof DIMENSION_LABELS)[])
    .map((d) => kv(DIMENSION_LABELS[d], `${Math.round(m.dimensions[d])}`))
    .join("");
  return card("Dimensions", `${radarChart(m.dimensions)}<dl class="kvs">${list}</dl>`, "span-2");
}

function modelsCard(m: Metrics): string {
  const top = m.models[0];
  const sub = top ? `Mostly ${escapeHtml(top.label)}` : "No model data";
  return card("Model usage", `${modelBars(m.models)}<p class="stat-sub">${sub}</p>`, "span-2");
}

function chronotypeCard(m: Metrics): string {
  const peak = `Peak at ${formatHour(m.chronotype.peakHour)}`;
  return card(
    "Chronotype",
    `${statBlock(m.chronotype.label, peak)}${hourHistogram(m.chronotype.hours, m.chronotype.peakHour)}`,
    "span-2",
  );
}

function weekdayCard(m: Metrics): string {
  const inner = `${statBlock(`Busiest: ${m.weekday.busiest}`, "Sessions per weekday")}`
    + weekdayChart(m.weekday.counts, m.weekday.busiest);
  return card("Weekday rhythm", inner, "span-2");
}

function planModeCard(m: Metrics): string {
  const sub = `Used plan mode in ${formatShare(m.planMode.hadRate)} of ${formatCount(m.planMode.denom)} Claude sessions`;
  return card("Plan-mode rate", statBlock(formatShare(m.planMode.openedRate), sub));
}

function promptLengthCard(m: Metrics): string {
  const headline = m.promptLength.underShortShare >= STRAIGHT_TO_POINT
    ? "Straight to the point"
    : `${m.promptLength.median} words median`;
  const sub = `${formatShare(m.promptLength.underShortShare)} of prompts under ${SHORT_WORDS} words`;
  return card("Prompt length", statBlock(headline, sub));
}

function parallelCard(m: Metrics): string {
  const projects = m.parallel.projects.map((p) => tag(p)).join("");
  const inner = `${statBlock(`${m.parallel.max} at once`, "Most parallel agents")}`
    + (projects ? `<ul class="tags">${projects}</ul>` : "");
  return card("Parallel agents", inner);
}

function politenessCard(m: Metrics): string {
  const sub = `${formatCount(m.politeness.thanks)} thank-yous logged`;
  return card("Politeness", statBlock(formatShare(m.politeness.politeShare), sub));
}

function steeringCard(m: Metrics): string {
  const sub = `${formatShare(m.steering.redirectShare)} of sessions redirected`;
  return card("Steering & redirects", statBlock(`${formatCount(m.steering.interrupts)} interrupts`, sub));
}

function longestSessionCard(m: Metrics): string {
  const s = m.longestSession;
  if (!s) return "";
  const sub = `${escapeHtml(s.project)} · ${escapeHtml(s.source)}`;
  return card("Longest session", statBlock(formatDuration(s.ms), sub));
}

function goToPhraseCard(m: Metrics): string {
  const p = m.goToPhrase;
  if (!p) return "";
  const sub = `${formatCount(p.count)} times across ${formatCount(p.sessions)} sessions`;
  return card("Go-to phrase", `<p class="quote">${escapeHtml(p.phrase)}</p><p class="stat-sub">${escapeHtml(sub)}</p>`);
}

function crashOutCard(m: Metrics): string {
  const c = m.crashOut;
  if (!c) return "";
  return card("Crash-out moment", quoteWithDate(c.text, c.ts));
}

function crypticCard(m: Metrics): string {
  const c = m.cryptic;
  if (!c) return "";
  return card("Most cryptic prompt", quoteWithDate(c.text, c.ts));
}

function quoteWithDate(text: string, ts: number): string {
  return `<p class="quote">${escapeHtml(text)}</p><p class="stat-sub">${escapeHtml(formatDate(ts))}</p>`;
}

function topProjectsCard(m: Metrics): string {
  if (m.topProjects.length === 0) return card("Top projects", `<p class="muted">${EMPTY}</p>`);
  const rows = m.topProjects.map((p) => kv(p.project, `${formatCount(p.sessions)} sessions`)).join("");
  return card("Top projects", `<dl class="kvs">${rows}</dl>`);
}

function decisionPatternsCard(n: Narrative): string {
  return bulletCard("Signature moves", n.decisionPatterns);
}

function growthEdgeCard(n: Narrative): string {
  return bulletCard("Growth edge", n.growthEdge);
}

function bulletCard(heading: string, items: readonly string[]): string {
  if (items.length === 0) return card(heading, `<p class="muted">${EMPTY}</p>`);
  const lis = items.map((i) => `<li>${escapeHtml(i)}</li>`).join("");
  return card(heading, `<ul class="bullets">${lis}</ul>`, "span-2");
}

function totalsCard(m: Metrics): string {
  const t = m.totals;
  const rows = [
    kv("Sessions", formatCount(t.sessions)),
    kv("Projects", formatCount(t.projects)),
    kv("Prompts", formatCount(t.prompts)),
    kv("Tool calls", formatCount(t.toolCalls)),
    kv("Edits (est.)", formatCount(t.editCalls)),
    kv("Thinking blocks", formatCount(t.thinkingBlocks)),
    kv("Output tokens", formatCount(t.outputTokens)),
    kv("Days covered", formatCount(m.range.days)),
  ].join("");
  return card("By the numbers", `<dl class="kvs">${rows}</dl>`, "span-2");
}

function footer(m: Metrics, n: Narrative): string {
  const t = m.totals;
  const stats = `${formatCount(t.sessions)} sessions · ${formatCount(t.projects)} projects`
    + ` · ${formatCount(t.filesFailed)} files failed to parse`;
  const provenance = `Prose source: ${escapeHtml(sourceLabel(n.source))} · Generated ${escapeHtml(formatDate(m.generatedAt))}`;
  return `<footer class="footer">`
    + `<p class="privacy"><strong>Computed locally from your own transcripts. `
    + `Nothing was sent to Y Combinator.</strong></p>`
    + `<p>${provenance}</p><p>${escapeHtml(stats)}</p></footer>`;
}

function sourceLabel(source: Narrative["source"]): string {
  if (source === "claude") return "your local Claude";
  if (source === "codex") return "your local Codex";
  return "rule-based template (no LLM)";
}

function kv(label: string, value: string): string {
  return `<div class="kv"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function tag(label: string): string {
  return `<li class="tag">${escapeHtml(label)}</li>`;
}
