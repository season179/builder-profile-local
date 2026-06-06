import type { InsightReport } from "../../insights/types.js";
import type { Metrics } from "../../metrics/types.js";
import type { Narrative } from "../../narrative/types.js";
import { escapeHtml as esc } from "../shared/escape.js";
import { improveSection } from "./improve.js";
import { MOTION_JS } from "./motion.js";
import {
  chronotypeCard,
  dimensionsCard,
  footer,
  heroSection,
  modelsCard,
  opportunityBanner,
  projectsCard,
  signatureCards,
  statTiles,
  weekdayCard,
} from "./sections.js";
import { REPORT_CSS_V2 } from "./theme.js";

/**
 * v2 report: Year-in-Review aesthetic + a grounded "how to improve" section.
 * Pure function — no I/O, no network, no Date.now (generatedAt comes from metrics).
 */
export function renderHtmlV2(m: Metrics, narrative: Narrative, insights: InsightReport): string {
  const title = `${narrative.archetypeTitle || m.archetype.name} — Builder Profile`;
  const body =
    heroSection(m, narrative) +
    opportunityBanner(insights.headline) +
    `<div class="grid">` +
    statTiles(m) +
    dimensionsCard(m) +
    chronotypeCard(m) +
    weekdayCard(m) +
    modelsCard(m) +
    signatureCards(m) +
    projectsCard(m) +
    `</div>` +
    improveSection(insights) +
    footer(m, narrative);

  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />`
    + `<meta name="viewport" content="width=device-width, initial-scale=1" />`
    + `<title>${esc(title)}</title><style>${REPORT_CSS_V2}</style></head>`
    + `<body><main class="wrap">${body}</main><script>${MOTION_JS}</script></body></html>`;
}
