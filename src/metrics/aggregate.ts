import {
  CRASHOUT_MIN_CAPS_RATIO,
  CRASHOUT_MIN_LEN,
  GOTO_MAX_WORDS,
  PHRASE_MAP_CAP,
  POLITE_RE,
  SHORT_WORDS,
  WEEKDAYS,
} from "../constants.js";
import { capsRatio, wordCount } from "../parse/util.js";
import type { SessionSummary } from "../parse/types.js";
import { argmax, medianFromHist, parallel, pickChronotype, ratio } from "./calc.js";
import { chooseArchetype, scoreDimensions, type DimInput } from "./dimensions.js";
import { isPhraseCandidate, looksLikePastedCode, normPhrase, typoScore } from "./text.js";
import type { Interval } from "./overlap.js";
import type { Metrics, ModelShare } from "./types.js";

const PRODUCT_RE =
  /\b(user|users|ship|launch|customer|ux|design|product|onboard|conversion|retention|flow)\b/i;
const THANKS_RE = /\b(thank|thanks|thx)\b/i;
const HIST_CAP = 100;

interface PhraseEntry {
  count: number;
  sessions: Set<string>;
}
interface Moment {
  text: string;
  ts: number;
  score: number;
}

/** Folds SessionSummary stream into bounded state, then emits Metrics. */
export class Aggregator {
  private sessions = 0;
  private claude = 0;
  private codex = 0;
  private prompts = 0;
  private toolCalls = 0;
  private editCalls = 0;
  private thinking = 0;
  private outTokens = 0;
  private interrupts = 0;
  private thanks = 0;
  private polite = 0;
  private productHits = 0;
  private underShort = 0;
  private minStart = 0;
  private maxEnd = 0;

  private planDenom = 0;
  private planOpened = 0;
  private planHad = 0;

  private readonly projects = new Map<string, number>();
  private readonly models = new Map<string, number>();
  private readonly hours = new Array<number>(24).fill(0);
  private readonly weekday = new Array<number>(7).fill(0);
  private readonly lenHist = new Array<number>(HIST_CAP + 1).fill(0);
  private readonly intervals: Interval[] = [];
  private readonly phrases = new Map<string, PhraseEntry>();
  private longest = { ms: 0, project: "", source: "claude" as SessionSummary["source"] };
  private crash: Moment | null = null;
  private crypticBest: Moment | null = null;

  add(s: SessionSummary): void {
    this.sessions++;
    if (s.source === "claude") this.claude++;
    else this.codex++;
    this.prompts += s.userPromptCount;
    this.toolCalls += s.toolCalls;
    this.editCalls += s.editCalls;
    this.thinking += s.thinkingBlocks;
    this.outTokens += s.outputTokens;
    this.interrupts += s.interrupts;
    this.projects.set(s.project, (this.projects.get(s.project) ?? 0) + 1);

    for (const label of Object.keys(s.models)) {
      this.models.set(label, (this.models.get(label) ?? 0) + 1);
    }
    if (s.source === "claude") {
      this.planDenom++;
      if (s.openedInPlanMode) this.planOpened++;
      if (s.hadPlanMode) this.planHad++;
    }
    this.foldTime(s);
    this.foldDuration(s);
    for (const p of s.prompts) this.foldPrompt(p.text, p.ts, s.sessionId);
  }

  private foldTime(s: SessionSummary): void {
    if (s.start > 0) {
      if (this.minStart === 0 || s.start < this.minStart) this.minStart = s.start;
    }
    if (s.end > this.maxEnd) this.maxEnd = s.end;
  }

  private foldDuration(s: SessionSummary): void {
    // Active windows are real working stretches (idle gaps removed). Fall back
    // to the whole [start,end] span only when an adapter didn't compute them.
    const windows =
      s.activeWindows && s.activeWindows.length > 0
        ? s.activeWindows
        : s.start > 0 && s.end > s.start
          ? [{ start: s.start, end: s.end }]
          : [];
    for (const w of windows) {
      this.intervals.push({ start: w.start, end: w.end, project: s.project });
    }
    const activeMs = s.longestActiveMs ?? (s.end > s.start ? s.end - s.start : 0);
    if (activeMs > this.longest.ms) {
      this.longest = { ms: activeMs, project: s.project, source: s.source };
    }
    // Sessions with no prompts still mark activity at their start hour.
    if (s.prompts.length === 0 && s.start > 0) this.bucketTime(s.start);
  }

  private foldPrompt(text: string, ts: number, sessionId: string): void {
    if (ts > 0) this.bucketTime(ts);
    const words = wordCount(text);
    const bucket = Math.min(words, HIST_CAP);
    this.lenHist[bucket] = (this.lenHist[bucket] ?? 0) + 1;
    if (words < SHORT_WORDS) this.underShort++;
    if (POLITE_RE.test(text)) this.polite++;
    if (THANKS_RE.test(text)) this.thanks++;
    if (PRODUCT_RE.test(text)) this.productHits++;
    this.foldPhrase(text, words, sessionId);
    this.foldCrash(text, ts);
    this.foldCryptic(text, ts, words);
  }

  private bucketTime(ts: number): void {
    const d = new Date(ts);
    const hourIndex = d.getHours();
    const dayIndex = d.getDay();
    const hours = this.hours;
    const weekday = this.weekday;
    if (hourIndex >= 0 && hourIndex < 24) hours[hourIndex] = (hours[hourIndex] ?? 0) + 1;
    if (dayIndex >= 0 && dayIndex < 7) weekday[dayIndex] = (weekday[dayIndex] ?? 0) + 1;
  }

  private foldPhrase(text: string, words: number, sessionId: string): void {
    const norm = normPhrase(text);
    if (!isPhraseCandidate(norm, words, GOTO_MAX_WORDS)) return;
    const entry = this.phrases.get(norm);
    if (entry) {
      entry.count++;
      entry.sessions.add(sessionId);
    } else {
      this.phrases.set(norm, { count: 1, sessions: new Set([sessionId]) });
    }
    if (this.phrases.size > PHRASE_MAP_CAP * 2) this.prunePhrases();
  }

  private prunePhrases(): void {
    for (const [k, v] of this.phrases) {
      if (v.count <= 1) this.phrases.delete(k);
    }
  }

  private foldCrash(text: string, ts: number): void {
    if (text.length < CRASHOUT_MIN_LEN) return;
    if (looksLikePastedCode(text)) return; // pasted errors aren't crash-outs
    const ratio = capsRatio(text);
    if (ratio < CRASHOUT_MIN_CAPS_RATIO) return;
    const score = ratio * Math.min(text.length, 200);
    if (!this.crash || score > this.crash.score) {
      this.crash = { text: text.slice(0, 240), ts, score };
    }
  }

  private foldCryptic(text: string, ts: number, words: number): void {
    if (words < 3 || words > 14) return;
    if (looksLikePastedCode(text)) return; // pasted snippets aren't cryptic prompts
    let score = typoScore(text);
    if (score === 0) return;
    const hour = new Date(ts).getHours();
    if (hour >= 0 && hour <= 4) score += 1; // late-night cryptic bonus
    if (!this.crypticBest || score > this.crypticBest.score) {
      this.crypticBest = { text: text.slice(0, 200), ts, score };
    }
  }

  finalize(generatedAt: number, filesFailed: number): Metrics {
    const models = this.modelShares();
    const peakHour = argmax(this.hours);
    const busyIdx = argmax(this.weekday);
    const dimInput = this.dimInput();
    const dimensions = scoreDimensions(dimInput);
    const archetype = chooseArchetype(dimInput);
    const days = this.minStart > 0 ? Math.max(1, Math.round((this.maxEnd - this.minStart) / 86_400_000)) : 0;
    return {
      generatedAt,
      range: { start: this.minStart, end: this.maxEnd, days },
      totals: this.buildTotals(filesFailed),
      models,
      chronotype: { ...pickChronotype(peakHour), peakHour, hours: [...this.hours] },
      weekday: { busiest: WEEKDAYS[busyIdx] ?? "—", counts: [...this.weekday] },
      planMode: {
        openedRate: ratio(this.planOpened, this.planDenom),
        hadRate: ratio(this.planHad, this.planDenom),
        denom: this.planDenom,
      },
      promptLength: {
        median: medianFromHist(this.lenHist),
        underShortShare: ratio(this.underShort, this.prompts),
        shortWords: SHORT_WORDS,
        total: this.prompts,
      },
      parallel: parallel(this.intervals),
      politeness: { thanks: this.thanks, politeShare: ratio(this.polite, this.prompts) },
      steering: {
        interrupts: this.interrupts,
        redirectShare: ratio(this.interrupts, this.prompts + this.interrupts),
      },
      longestSession: this.longest.ms > 0 ? { ...this.longest } : null,
      goToPhrase: this.topPhrase(),
      crashOut: this.crash ? { text: this.crash.text, ts: this.crash.ts } : null,
      cryptic: this.crypticBest ? { text: this.crypticBest.text, ts: this.crypticBest.ts } : null,
      topProjects: this.topProjects(),
      dimensions,
      archetype,
    };
  }

  private buildTotals(filesFailed: number): Metrics["totals"] {
    return {
      sessions: this.sessions,
      claudeSessions: this.claude,
      codexSessions: this.codex,
      projects: this.projects.size,
      prompts: this.prompts,
      toolCalls: this.toolCalls,
      editCalls: this.editCalls,
      thinkingBlocks: this.thinking,
      outputTokens: this.outTokens,
      filesFailed,
    };
  }

  private modelShares(): ModelShare[] {
    const out: ModelShare[] = [];
    for (const [label, count] of this.models) {
      out.push({ label, sessions: count, share: ratio(count, this.sessions) });
    }
    return out.sort((a, b) => b.sessions - a.sessions);
  }

  private topPhrase(): Metrics["goToPhrase"] {
    let best: { phrase: string; count: number; sessions: number } | null = null;
    for (const [phrase, e] of this.phrases) {
      if (e.count < 2) continue;
      if (!best || e.count > best.count) best = { phrase, count: e.count, sessions: e.sessions.size };
    }
    return best;
  }

  private topProjects(): Metrics["topProjects"] {
    return [...this.projects]
      .map(([project, sessions]) => ({ project, sessions }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 8);
  }

  private dimInput(): DimInput {
    const n = Math.max(1, this.sessions);
    return {
      redirectShare: ratio(this.interrupts, this.prompts + this.interrupts),
      planOpenedRate: ratio(this.planOpened, this.planDenom),
      planHadRate: ratio(this.planHad, this.planDenom),
      editsPerSession: this.editCalls / n,
      toolsPerSession: this.toolCalls / n,
      thinkingPerSession: this.thinking / n,
      parallelMax: parallel(this.intervals).max,
      productShare: ratio(this.productHits, this.prompts),
    };
  }
}
