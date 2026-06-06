export interface Interval {
  readonly start: number;
  readonly end: number;
  readonly project: string;
}

export interface PeakOverlap {
  /** Maximum number of sessions active at the same instant. */
  readonly max: number;
  /** Distinct projects active during a peak instant. */
  readonly projects: string[];
}

/**
 * Maximum number of simultaneously-active intervals (parallel agents),
 * via a sweep line over start/end events. Zero-length and unknown-time
 * intervals are ignored.
 */
export function maxConcurrent(intervals: readonly Interval[]): PeakOverlap {
  type Ev = { t: number; delta: number; project: string };
  const events: Ev[] = [];
  for (const iv of intervals) {
    if (iv.start <= 0 || iv.end <= iv.start) continue;
    events.push({ t: iv.start, delta: 1, project: iv.project });
    events.push({ t: iv.end, delta: -1, project: iv.project });
  }
  // Ends before starts at the same instant so touching intervals don't "overlap".
  events.sort((a, b) => a.t - b.t || a.delta - b.delta);

  let active = 0;
  let max = 0;
  const activeProjects = new Map<string, number>();
  let peakProjects: string[] = [];

  for (const ev of events) {
    if (ev.delta === 1) {
      active++;
      activeProjects.set(ev.project, (activeProjects.get(ev.project) ?? 0) + 1);
    } else {
      active--;
      const n = (activeProjects.get(ev.project) ?? 0) - 1;
      if (n <= 0) activeProjects.delete(ev.project);
      else activeProjects.set(ev.project, n);
    }
    if (active > max) {
      max = active;
      peakProjects = [...activeProjects.keys()];
    }
  }
  return { max, projects: peakProjects };
}
