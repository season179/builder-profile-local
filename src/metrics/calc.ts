import { CHRONOTYPES } from "../constants.js";
import { maxConcurrent, type Interval } from "./overlap.js";

/** Peak concurrent active windows + the projects active at that peak. */
export function parallel(intervals: Interval[]): { max: number; projects: string[] } {
  const p = maxConcurrent(intervals);
  return { max: p.max, projects: p.projects };
}

/** Safe division: 0 when the denominator is 0. */
export function ratio(num: number, den: number): number {
  return den > 0 ? num / den : 0;
}

/** Index of the largest value (first on ties). */
export function argmax(arr: readonly number[]): number {
  let bi = 0;
  let bv = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i] ?? 0;
    if (v > bv) {
      bv = v;
      bi = i;
    }
  }
  return bi;
}

/** Chronotype band containing the peak local hour (handles the night-owl wrap). */
export function pickChronotype(peakHour: number): { id: string; label: string } {
  for (const c of CHRONOTYPES) {
    const wraps = c.start > c.end;
    const inBand = wraps
      ? peakHour >= c.start || peakHour < c.end
      : peakHour >= c.start && peakHour < c.end;
    if (inBand) return { id: c.id, label: c.label };
  }
  return { id: "unknown", label: "—" };
}

/** Median word count from a word-count histogram (bucketed). */
export function medianFromHist(hist: readonly number[]): number {
  const total = hist.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  const half = total / 2;
  let cum = 0;
  for (let i = 0; i < hist.length; i++) {
    cum += hist[i] ?? 0;
    if (cum >= half) return i;
  }
  return 0;
}
