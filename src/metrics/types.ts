import type { DimensionId } from "../constants.js";
import type { Engine } from "../parse/types.js";

export interface ModelShare {
  readonly label: string;
  readonly sessions: number;
  /** fraction of sessions 0–1. */
  readonly share: number;
}

export interface PhraseStat {
  readonly phrase: string;
  readonly count: number;
  readonly sessions: number;
}

export interface PromptMoment {
  readonly text: string;
  readonly ts: number;
}

export interface ProjectStat {
  readonly project: string;
  readonly sessions: number;
}

/** Everything the HTML report renders. Pure data, JSON-serializable. */
export interface Metrics {
  /** epoch ms, stamped by the caller. */
  readonly generatedAt: number;
  readonly range: { readonly start: number; readonly end: number; readonly days: number };
  readonly totals: {
    readonly sessions: number;
    readonly claudeSessions: number;
    readonly codexSessions: number;
    readonly projects: number;
    readonly prompts: number;
    readonly toolCalls: number;
    readonly editCalls: number;
    readonly thinkingBlocks: number;
    readonly outputTokens: number;
    readonly filesFailed: number;
  };
  /** desc by sessions. */
  readonly models: readonly ModelShare[];
  readonly chronotype: {
    readonly id: string;
    readonly label: string;
    readonly peakHour: number;
    /** length 24, activity count per local hour. */
    readonly hours: readonly number[];
  };
  readonly weekday: {
    readonly busiest: string;
    /** length 7, Sun..Sat. */
    readonly counts: readonly number[];
  };
  /** Claude-only; denom = number of Claude sessions. */
  readonly planMode: { readonly openedRate: number; readonly hadRate: number; readonly denom: number };
  readonly promptLength: {
    readonly median: number;
    readonly underShortShare: number;
    readonly shortWords: number;
    readonly total: number;
  };
  readonly parallel: { readonly max: number; readonly projects: readonly string[] };
  readonly politeness: { readonly thanks: number; readonly politeShare: number };
  readonly steering: { readonly interrupts: number; readonly redirectShare: number };
  readonly longestSession: {
    readonly ms: number;
    readonly project: string;
    readonly source: Engine;
  } | null;
  readonly goToPhrase: PhraseStat | null;
  readonly crashOut: PromptMoment | null;
  readonly cryptic: PromptMoment | null;
  readonly topProjects: readonly ProjectStat[];
  readonly dimensions: Readonly<Record<DimensionId, number>>;
  readonly archetype: { readonly id: string; readonly name: string; readonly blurb: string };
}
