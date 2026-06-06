/** Pure inline-SVG chart generators. No <script>, no external fonts/assets.
 *  Colors come from `currentColor` and CSS classes so the stylesheet themes them. */

import { DIMENSIONS, DIMENSION_LABELS, WEEKDAYS } from "../../constants.js";
import type { DimensionId } from "../../constants.js";
import type { ModelShare } from "../../metrics/types.js";
import { escapeHtml } from "./escape.js";
import { formatHour, formatShare } from "./format.js";

// Viewbox is wider than tall to leave horizontal room for axis labels, which
// would otherwise overflow a square box and get clipped by the SVG bounds.
const RADAR_W = 380;
const RADAR_H = 280;
const RADAR_CX = RADAR_W / 2;
const RADAR_CY = 138;
const RADAR_RADIUS = 80;
const RADAR_LABEL_RADIUS = RADAR_RADIUS + 20;
const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;
const DIM_MAX = 100;
const RADAR_RINGS = [0.25, 0.5, 0.75, 1] as const;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Vertex on the radar for axis `i` of `n`, scaled by `frac` (0–1). Top-aligned. */
function radarPoint(i: number, n: number, frac: number, radius: number): Point {
  const angle = (FULL_TURN * i) / n - QUARTER_TURN;
  return {
    x: RADAR_CX + Math.cos(angle) * radius * frac,
    y: RADAR_CY + Math.sin(angle) * radius * frac,
  };
}

function pointsAttr(points: readonly Point[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

/** Pentagon radar for the 5 dimensions (each value already 0–100). */
export function radarChart(dimensions: Readonly<Record<DimensionId, number>>): string {
  const n = DIMENSIONS.length;
  const rings = RADAR_RINGS.map((r) => {
    const ring = DIMENSIONS.map((_, i) => radarPoint(i, n, r, RADAR_RADIUS));
    return `<polygon class="radar-ring" points="${pointsAttr(ring)}" />`;
  }).join("");
  const spokes = DIMENSIONS.map((_, i) => {
    const p = radarPoint(i, n, 1, RADAR_RADIUS);
    return `<line class="radar-spoke" x1="${RADAR_CX}" y1="${RADAR_CY}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" />`;
  }).join("");
  const valuePoints = DIMENSIONS.map((dim, i) =>
    radarPoint(i, n, clamp01(dimensions[dim] / DIM_MAX), RADAR_RADIUS),
  );
  const labels = radarLabels(n);
  return `<svg class="chart radar" viewBox="0 0 ${RADAR_W} ${RADAR_H}" role="img" aria-label="Dimension scores">`
    + `${rings}${spokes}`
    + `<polygon class="radar-area" points="${pointsAttr(valuePoints)}" />`
    + valuePoints.map((p) => `<circle class="radar-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" />`).join("")
    + `${labels}</svg>`;
}

/** Shorter forms so long axis labels don't overflow the radar box. */
const RADAR_SHORT: Partial<Record<DimensionId, string>> = { product: "Product" };

function radarLabels(n: number): string {
  return DIMENSIONS.map((dim, i) => {
    const p = radarPoint(i, n, 1, RADAR_LABEL_RADIUS);
    const anchor = labelAnchor(p.x);
    const label = RADAR_SHORT[dim] ?? DIMENSION_LABELS[dim];
    return `<text class="radar-label" x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle">${escapeHtml(label)}</text>`;
  }).join("");
}

function labelAnchor(x: number): string {
  if (x < RADAR_CX - 4) return "end";
  if (x > RADAR_CX + 4) return "start";
  return "middle";
}

const HOURS_IN_DAY = 24;
const HIST_W = 480;
const HIST_H = 140;
const HIST_PAD_BOTTOM = 20;
const HIST_GAP = 2;

/** 24-bar activity histogram. The bar at `peakHour` gets the highlight class. */
export function hourHistogram(hours: readonly number[], peakHour: number): string {
  const max = Math.max(1, ...hours.map((h) => safe(h)));
  const slot = HIST_W / HOURS_IN_DAY;
  const barW = slot - HIST_GAP;
  const plotH = HIST_H - HIST_PAD_BOTTOM;
  const bars = Array.from({ length: HOURS_IN_DAY }, (_, i) => {
    const v = safe(hours[i]);
    const h = (v / max) * (plotH - 4);
    const x = i * slot + HIST_GAP / 2;
    const y = plotH - h;
    const cls = i === peakHour ? "bar bar-peak" : "bar";
    const title = `${formatHour(i)}: ${v}`;
    return `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="1"><title>${escapeHtml(title)}</title></rect>`;
  }).join("");
  const ticks = [0, 6, 12, 18].map((hr) => {
    const x = hr * slot + slot / 2;
    return `<text class="axis-tick" x="${x.toFixed(1)}" y="${HIST_H - 4}" text-anchor="middle">${formatHour(hr)}</text>`;
  }).join("");
  return `<svg class="chart hist" viewBox="0 0 ${HIST_W} ${HIST_H}" role="img" aria-label="Activity by hour">${bars}${ticks}</svg>`;
}

const MODEL_W = 480;
const MODEL_ROW_H = 30;
const MODEL_LABEL_W = 150;
const MODEL_TRACK_PAD = 56;
const MODEL_TOP_N = 5;

/** Horizontal bar list for the top models, widths = share of sessions. */
export function modelBars(models: readonly ModelShare[]): string {
  const top = models.slice(0, MODEL_TOP_N);
  if (top.length === 0) return `<p class="muted">No model data.</p>`;
  const maxShare = Math.max(...top.map((m) => clamp01(m.share)), 0.0001);
  const trackW = MODEL_W - MODEL_LABEL_W - MODEL_TRACK_PAD;
  const height = top.length * MODEL_ROW_H;
  const rows = top.map((m, i) => {
    const y = i * MODEL_ROW_H;
    const w = (clamp01(m.share) / maxShare) * trackW;
    return `<g transform="translate(0 ${y})">`
      + `<text class="model-label" x="0" y="${MODEL_ROW_H / 2 + 4}">${escapeHtml(m.label)}</text>`
      + `<rect class="bar-track" x="${MODEL_LABEL_W}" y="6" width="${trackW}" height="${MODEL_ROW_H - 14}" rx="3" />`
      + `<rect class="bar bar-h" x="${MODEL_LABEL_W}" y="6" width="${Math.max(2, w).toFixed(1)}" height="${MODEL_ROW_H - 14}" rx="3" />`
      + `<text class="model-pct" x="${MODEL_W}" y="${MODEL_ROW_H / 2 + 4}" text-anchor="end">${formatShare(m.share)}</text>`
      + `</g>`;
  }).join("");
  return `<svg class="chart models" viewBox="0 0 ${MODEL_W} ${height}" role="img" aria-label="Model usage share">${rows}</svg>`;
}

const WD_W = 480;
const WD_H = 130;
const WD_PAD_BOTTOM = 22;
const WD_GAP = 8;
const WD_COUNT = 7;

/** 7-bar weekday chart (Sun..Sat). The busiest day gets the highlight class. */
export function weekdayChart(counts: readonly number[], busiest: string): string {
  const max = Math.max(1, ...counts.map((c) => safe(c)));
  const slot = WD_W / WD_COUNT;
  const barW = slot - WD_GAP;
  const plotH = WD_H - WD_PAD_BOTTOM;
  const bars = Array.from({ length: WD_COUNT }, (_, i) => {
    const v = safe(counts[i]);
    const label = WEEKDAYS[i] ?? "";
    const h = (v / max) * (plotH - 4);
    const x = i * slot + WD_GAP / 2;
    const y = plotH - h;
    const cls = label === busiest ? "bar bar-peak" : "bar";
    return `<g><rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="2"><title>${escapeHtml(`${label}: ${v}`)}</title></rect>`
      + `<text class="axis-tick" x="${(x + barW / 2).toFixed(1)}" y="${WD_H - 6}" text-anchor="middle">${escapeHtml(label.slice(0, 3))}</text></g>`;
  }).join("");
  return `<svg class="chart weekday" viewBox="0 0 ${WD_W} ${WD_H}" role="img" aria-label="Activity by weekday">${bars}</svg>`;
}

function safe(n: number | undefined): number {
  return typeof n === "number" && Number.isFinite(n) ? Math.max(0, n) : 0;
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}
