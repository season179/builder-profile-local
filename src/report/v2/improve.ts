import type { Insight, InsightReport } from "../../insights/types.js";
import { escapeHtml as esc } from "../shared/escape.js";

/** The "how to improve" section: ranked insight cards with examples + prompts. */
export function improveSection(report: InsightReport): string {
  if (report.insights.length === 0) return "";
  const cards = report.insights.map(insightCard).join("");
  return `<h2 class="section-head reveal">How to level up</h2>`
    + `<p class="section-sub reveal">Grounded in your own sessions — every point cites a real number, with examples and prompts you can copy.</p>`
    + `<div class="grid">${cards}</div>`;
}

function insightCard(i: Insight): string {
  const span = i.priority === "high" ? 12 : 6;
  const pri = i.priority === "high" ? " pri-high" : "";
  return `<div class="card insight reveal span${span}${pri}">`
    + `<div class="tagrow"><span class="tag t-${i.tone}">${esc(i.tone)}</span>`
    + `<span class="tag">${esc(i.priority)} priority</span></div>`
    + `<h3>${esc(i.title)}</h3>`
    + `<p class="obs">${esc(i.observation)}</p>`
    + `<p class="rec">${esc(i.recommendation)}</p>`
    + rewriteBlock(i)
    + templateBlock(i)
    + `</div>`;
}

function rewriteBlock(i: Insight): string {
  if (!i.rewrite) return "";
  const r = i.rewrite;
  return `<div class="rewrite">`
    + `<div class="rw before"><span class="lbl">Instead of</span>${esc(r.before)}</div>`
    + `<div class="rw after"><span class="lbl a">Try</span>${esc(r.after)}</div>`
    + `</div><p class="why">${esc(r.why)}</p>`;
}

function templateBlock(i: Insight): string {
  if (!i.promptTemplate) return "";
  return `<div class="tmpl"><button class="copy-btn" data-copy="${esc(i.promptTemplate)}">Copy</button>`
    + `<div class="rw"><span class="lbl">Reusable prompt</span>${esc(i.promptTemplate)}</div></div>`;
}
