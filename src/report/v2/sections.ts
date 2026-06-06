import { DIMENSIONS, DIMENSION_LABELS } from "../../constants.js";
import type { Metrics } from "../../metrics/types.js";
import type { Narrative } from "../../narrative/types.js";
import { hourHistogram, modelBars, radarChart, weekdayChart } from "../shared/charts.js";
import { escapeHtml as esc } from "../shared/escape.js";
import { formatCount, formatDate, formatDuration, formatHour, formatShare } from "../shared/format.js";

/** A big-number stat tile. `count` enables the count-up animation. */
function tile(opts: {
  label: string;
  big: string;
  count?: number;
  suf?: string;
  dec?: number;
  unit?: string;
  ctx?: string;
  span?: number;
  cls?: string;
}): string {
  const span = opts.span ?? 4;
  const big = opts.count !== undefined
    ? `<span class="num" data-count="${opts.count}" data-suf="${esc(opts.suf ?? "")}" data-dec="${opts.dec ?? 0}">0${esc(opts.suf ?? "")}</span>`
    : `<span class="num">${esc(opts.big)}</span>`;
  const unit = opts.unit ? `<span class="unit">${esc(opts.unit)}</span>` : "";
  const ctx = opts.ctx ? `<p class="ctx">${opts.ctx}</p>` : "";
  return `<div class="card stat reveal span${span} ${opts.cls ?? ""}"><h2>${esc(opts.label)}</h2>`
    + `<div class="big ${opts.cls ?? "accent"}">${big}${unit}</div>${ctx}</div>`;
}

export function heroSection(m: Metrics, n: Narrative): string {
  const days = m.range.days;
  // The template summary leads with the archetype blurb — drop the duplicate.
  const summary = n.summary.startsWith(m.archetype.blurb)
    ? n.summary.slice(m.archetype.blurb.length).trim()
    : n.summary;
  return `<section class="hero reveal">`
    + `<p class="eyebrow">Your Builder Profile</p>`
    + `<h1>${esc(n.archetypeTitle || m.archetype.name)}</h1>`
    + `<p class="blurb">${esc(m.archetype.blurb)}</p>`
    + `<p class="summary">${esc(summary)}</p>`
    + `<div class="hero-stats">`
    + heroStat("Sessions", formatCount(m.totals.sessions))
    + heroStat("Projects", formatCount(m.totals.projects))
    + heroStat("Window", days > 0 ? `${formatCount(days)} days` : "—")
    + heroStat("Prompts", formatCount(m.totals.prompts))
    + `</div></section>`;
}

function heroStat(k: string, v: string): string {
  return `<div><span class="k">${esc(k)}</span><span class="v num">${esc(v)}</span></div>`;
}

export function opportunityBanner(headline: string): string {
  if (!headline) return "";
  return `<div class="opportunity reveal"><span class="badge">Top opportunity</span><p>${esc(headline)}</p></div>`;
}

export function statTiles(m: Metrics): string {
  const top = m.models[0];
  const second = m.models[1];
  const modelCtx = top
    ? `<b>${esc(top.label)}</b>${second ? ` · then ${esc(second.label)} (${formatShare(second.share)})` : ""}`
    : "—";
  const parallelCtx = m.parallel.projects.length
    ? `at once · across <b>${esc(m.parallel.projects.slice(0, 3).join(", "))}</b>`
    : "at peak";
  const longest = m.longestSession;
  const longestCtx = longest && longest.project && longest.project !== "unknown"
    ? `continuous · in <b>${esc(longest.project)}</b>`
    : "longest continuous stretch";

  return [
    top ? tile({ label: "Most-used model", big: "", count: Math.round(top.share * 100), suf: "%", ctx: modelCtx }) : "",
    tile({ label: "Peak hours", big: formatHour(m.chronotype.peakHour).toUpperCase(), cls: "warm",
      ctx: `<b>${esc(m.chronotype.label)}</b> · busiest <b>${esc(m.weekday.busiest)}</b>` }),
    tile({ label: "Parallel agents", big: "", count: m.parallel.max, ctx: parallelCtx }),
    tile({ label: "Median prompt", big: "", count: m.promptLength.median, unit: "words",
      ctx: `${formatShare(m.promptLength.underShortShare)} under ${m.promptLength.shortWords} words` }),
    longest ? tile({ label: "Longest session", big: formatDuration(longest.ms), cls: "warm", ctx: longestCtx }) : "",
    tile({ label: "File edits", big: "", count: m.totals.editCalls,
      ctx: `est. from tool calls · <b>${formatCount(m.totals.toolCalls)}</b> total tool calls` }),
    tile({ label: "Redirect rate", big: shareBig(m.steering.redirectShare), cls: "accent",
      ctx: `<b>${formatCount(m.steering.interrupts)}</b> interrupts mid-task` }),
    tile({ label: "Plan mode", big: shareBig(m.planMode.openedRate), cls: "accent",
      ctx: `opened in plan in ${formatShare(m.planMode.openedRate)} of ${formatCount(m.planMode.denom)} Claude sessions` }),
    tile({ label: "Politeness", big: "", count: m.politeness.thanks,
      ctx: `thank-yous logged — the robots will remember` }),
  ].join("");
}

/** Share as a big string, "<1%" when tiny so it doesn't read as broken. */
function shareBig(share: number): string {
  if (share > 0 && share < 0.005) return "<1%";
  return `${Math.round(share * 100)}%`;
}

export function dimensionsCard(m: Metrics): string {
  const rows = DIMENSIONS.map((d) => {
    const v = m.dimensions[d];
    return `<div class="dim-row"><span class="lab">${esc(DIMENSION_LABELS[d])}</span>`
      + `<span class="track"><span class="fill" style="width:${v}%"></span></span>`
      + `<span class="val">${v}</span></div>`;
  }).join("");
  return `<div class="card span6 reveal"><h2>Dimensions — relative emphasis</h2>`
    + radarChart(m.dimensions) + `<div class="dim-list">${rows}</div></div>`;
}

export function chronotypeCard(m: Metrics): string {
  return `<div class="card span6 reveal"><h2>When you build · peak ${esc(formatHour(m.chronotype.peakHour))}</h2>`
    + hourHistogram(m.chronotype.hours, m.chronotype.peakHour) + `</div>`;
}

export function weekdayCard(m: Metrics): string {
  return `<div class="card span6 reveal"><h2>Weekday rhythm · busiest ${esc(m.weekday.busiest)}</h2>`
    + weekdayChart(m.weekday.counts, m.weekday.busiest) + `</div>`;
}

export function modelsCard(m: Metrics): string {
  return `<div class="card span6 reveal"><h2>Model usage</h2>${modelBars(m.models)}</div>`;
}

export function signatureCards(m: Metrics): string {
  const cards: string[] = [];
  if (m.goToPhrase) {
    cards.push(`<div class="card span4 reveal"><h2>Go-to phrase</h2>`
      + `<p class="quote">"${esc(m.goToPhrase.phrase)}"</p>`
      + `<p class="meta">${formatCount(m.goToPhrase.count)}× across ${formatCount(m.goToPhrase.sessions)} sessions</p></div>`);
  }
  if (m.crashOut) {
    cards.push(`<div class="card span4 reveal"><h2>Biggest crash-out</h2>`
      + `<p class="quote warm-q">"${esc(m.crashOut.text)}"</p>`
      + `<p class="meta">${esc(formatDate(m.crashOut.ts))}</p></div>`);
  }
  if (m.cryptic) {
    cards.push(`<div class="card span4 reveal"><h2>Most cryptic prompt</h2>`
      + `<p class="quote">"${esc(m.cryptic.text)}"</p>`
      + `<p class="meta">${esc(formatDate(m.cryptic.ts))}</p></div>`);
  }
  return cards.join("");
}

export function projectsCard(m: Metrics): string {
  if (m.topProjects.length === 0) return "";
  const rows = m.topProjects.map((p) =>
    `<div class="proj"><span>${esc(p.project)}</span><span class="n">${formatCount(p.sessions)} sessions</span></div>`,
  ).join("");
  return `<div class="card span6 reveal"><h2>Top projects</h2>${rows}</div>`;
}

export function footer(m: Metrics, n: Narrative): string {
  const sourceLabel = n.source === "template" ? "rule-based (no LLM)" : `your own ${n.source} sub`;
  return `<footer class="foot reveal">`
    + `<p class="guarantee">Computed locally from your own transcripts. Nothing was sent to Y Combinator.</p>`
    + `<div class="row">`
    + `<span>Generated ${esc(formatDate(m.generatedAt))}</span>`
    + `<span>${formatCount(m.totals.sessions)} sessions · ${formatCount(m.totals.projects)} projects · ${formatCount(m.totals.filesFailed)} skipped</span>`
    + `<span>Narrative: ${esc(sourceLabel)}</span>`
    + `<span>Claude ${formatCount(m.totals.claudeSessions)} · Codex ${formatCount(m.totals.codexSessions)}</span>`
    + `</div></footer>`;
}
