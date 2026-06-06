import path from "node:path";

/** Epoch ms from an ISO string (or anything Date.parse handles); 0 on failure. */
export function parseTs(v: unknown): number {
  if (typeof v !== "string") return 0;
  const t = Date.parse(v);
  return Number.isNaN(t) ? 0 : t;
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

/** Repo/project name = last path segment of cwd. */
export function projectFromCwd(cwd: string): string {
  if (!cwd) return "unknown";
  const base = path.basename(cwd);
  return base.length > 0 ? base : "unknown";
}

/** Word count of free text (collapses whitespace). */
export function wordCount(text: string): number {
  const t = text.trim();
  if (t.length === 0) return 0;
  return t.split(/\s+/).length;
}

/** Events more than this far apart belong to separate active windows. */
export const GAP_MS = 30 * 60 * 1000;

/**
 * Split event timestamps into active windows on >GAP_MS gaps, so a session
 * resumed days later counts its working stretches — not the idle span between.
 */
export function computeWindows(tss: readonly number[]): {
  windows: { start: number; end: number }[];
  longestActiveMs: number;
} {
  if (tss.length === 0) return { windows: [], longestActiveMs: 0 };
  const sorted = [...tss].sort((a, b) => a - b);
  const windows: { start: number; end: number }[] = [];
  let wStart = sorted[0]!;
  let prev = sorted[0]!;
  for (let i = 1; i < sorted.length; i++) {
    const t = sorted[i]!;
    if (t - prev > GAP_MS) {
      windows.push({ start: wStart, end: prev });
      wStart = t;
    }
    prev = t;
  }
  windows.push({ start: wStart, end: prev });
  let longest = 0;
  for (const w of windows) longest = Math.max(longest, w.end - w.start);
  return { windows, longestActiveMs: longest };
}

/** Fraction of alphabetic characters that are uppercase (0 if no letters). */
export function capsRatio(text: string): number {
  let upper = 0;
  let letters = 0;
  for (const ch of text) {
    if (ch >= "A" && ch <= "Z") {
      upper++;
      letters++;
    } else if (ch >= "a" && ch <= "z") {
      letters++;
    }
  }
  return letters === 0 ? 0 : upper / letters;
}
