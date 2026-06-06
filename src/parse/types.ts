/**
 * Normalized contract shared by every transcript adapter.
 * One transcript file → one SessionSummary. Summaries are folded into the
 * Aggregator and then discarded, so per-session text fields are transient
 * (only one session's worth is ever resident).
 */

export type Engine = "claude" | "codex";

/** A single typed human prompt, kept only long enough to fold into aggregates. */
export interface PromptText {
  /** Raw typed text (top-level human prompts only — not tool results or injected context). */
  readonly text: string;
  /** Epoch ms of the prompt. */
  readonly ts: number;
}

/** Folded summary of one transcript session. Bounded in size except `prompts`. */
export interface SessionSummary {
  readonly source: Engine;
  readonly sessionId: string;
  /** basename of cwd — the repo/project the session ran in. */
  readonly project: string;
  readonly cwd: string;
  readonly gitBranch?: string;

  /** Epoch ms of first / last event in the session. 0 if unknown. */
  readonly start: number;
  readonly end: number;

  /**
   * Gap-bounded active windows (split where consecutive events are >30min
   * apart) — the session's real working stretches, not idle resume spans.
   * Optional: adapters that don't compute it fall back to [start,end].
   */
  readonly activeWindows?: readonly { readonly start: number; readonly end: number }[];
  /** Longest single active window in ms. Falls back to end-start downstream. */
  readonly longestActiveMs?: number;

  /** model label → number of assistant messages on that model. */
  readonly models: Readonly<Record<string, number>>;

  readonly userPromptCount: number;
  readonly toolCalls: number;
  /** file-editing tool calls (Edit/Write/etc). Labeled as an estimate downstream. */
  readonly editCalls: number;
  readonly thinkingBlocks: number;
  readonly outputTokens: number;

  /** Claude-only signals; false for Codex (no plan-mode concept). */
  readonly openedInPlanMode: boolean;
  readonly hadPlanMode: boolean;

  /** True if this session is a dispatched subagent (Claude isSidechain). */
  readonly sidechain: boolean;
  /** count of "[Request interrupted by user]" markers — steering signal. */
  readonly interrupts: number;

  /** Transient: this session's real human prompts, for n-gram/length/tone folds. */
  readonly prompts: readonly PromptText[];
}

/** Result of parsing a directory: summaries plus parse-health counters. */
export interface ParseResult {
  readonly summaries: SessionSummary[];
  readonly filesSeen: number;
  readonly filesFailed: number;
  readonly linesSkipped: number;
}
