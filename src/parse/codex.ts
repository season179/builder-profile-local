import { NON_PROMPT_MARKERS } from "../constants.js";
import type { PromptText, SessionSummary } from "./types.js";
import { asString, computeWindows, isRecord, parseTs, projectFromCwd } from "./util.js";
import { findJsonl, readLines } from "./walk.js";

/** Mutable accumulator while folding one Codex session file. */
interface Acc {
  sessionId: string;
  cwd: string;
  gitBranch: string;
  start: number;
  end: number;
  models: Record<string, number>;
  userPromptCount: number;
  toolCalls: number;
  editCalls: number;
  thinkingBlocks: number;
  outputTokens: number;
  prompts: PromptText[];
  /** every event timestamp, for gap-bounded active-window computation. */
  tss: number[];
}

function freshAcc(sessionId: string): Acc {
  return {
    sessionId,
    cwd: "",
    gitBranch: "",
    start: 0,
    end: 0,
    models: {},
    userPromptCount: 0,
    toolCalls: 0,
    editCalls: 0,
    thinkingBlocks: 0,
    outputTokens: 0,
    prompts: [],
    tss: [],
  };
}

/** Stream every Codex session under `dir`, yielding one summary per file. */
export function* iterCodexSessions(
  dir: string,
  limit = 0,
): Generator<SessionSummary, void, void> {
  const files = findJsonl(dir);
  const capped = limit > 0 ? files.slice(0, limit) : files;
  for (const file of capped) {
    const summary = parseCodexFile(file);
    if (summary) yield summary;
  }
}

/** Parse one Codex `.jsonl` into a SessionSummary. Defensive: bad lines skipped. */
export function parseCodexFile(file: string): SessionSummary | null {
  let lines: string[];
  try {
    lines = readLines(file);
  } catch {
    return null;
  }
  const acc = freshAcc(fileSessionId(file));
  let parsed = 0;

  for (const line of lines) {
    let obj: unknown;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isRecord(obj)) continue;
    parsed++;
    foldLine(acc, obj);
  }
  if (parsed === 0) return null;
  return finalize(acc);
}

function foldLine(acc: Acc, obj: Record<string, unknown>): void {
  const ts = parseTs(obj.timestamp);
  if (ts > 0) {
    if (acc.start === 0 || ts < acc.start) acc.start = ts;
    if (ts > acc.end) acc.end = ts;
    acc.tss.push(ts);
  }
  const payload = isRecord(obj.payload) ? obj.payload : undefined;
  if (!payload) return;

  const type = asString(obj.type);
  if (type === "session_meta") foldMeta(acc, payload);
  else if (type === "turn_context") foldTurnContext(acc, payload);
  else if (type === "event_msg") foldEventMsg(acc, payload, ts);
  else if (type === "response_item") foldResponseItem(acc, payload);
}

function foldMeta(acc: Acc, payload: Record<string, unknown>): void {
  const id = asString(payload.id);
  if (id) acc.sessionId = id;
  if (acc.cwd === "" && typeof payload.cwd === "string") acc.cwd = payload.cwd;
  const git = isRecord(payload.git) ? payload.git : undefined;
  if (acc.gitBranch === "" && git && typeof git.branch === "string") acc.gitBranch = git.branch;
}

/** Each turn_context names the active model — used as a proxy for assistant turns. */
function foldTurnContext(acc: Acc, payload: Record<string, unknown>): void {
  if (acc.cwd === "" && typeof payload.cwd === "string") acc.cwd = payload.cwd;
  const model = asString(payload.model);
  if (model) acc.models[model] = (acc.models[model] ?? 0) + 1;
}

function foldEventMsg(acc: Acc, payload: Record<string, unknown>, ts: number): void {
  const type = asString(payload.type);
  if (type === "token_count") {
    foldTokenCount(acc, payload);
    return;
  }
  if (type !== "user_message") return;
  const text = asString(payload.message);
  if (text.trim().length === 0 || isInjected(text)) return;
  acc.userPromptCount++;
  acc.prompts.push({ text, ts });
}

function foldResponseItem(acc: Acc, payload: Record<string, unknown>): void {
  const type = asString(payload.type);
  if (type === "reasoning") acc.thinkingBlocks++;
  else if (type === "function_call") {
    acc.toolCalls++;
    if (isEditCall(payload)) acc.editCalls++;
  }
}

/** A function_call is an edit when it applies a patch (by name or in its args). */
function isEditCall(payload: Record<string, unknown>): boolean {
  if (asString(payload.name) === "apply_patch") return true;
  return typeof payload.arguments === "string" && payload.arguments.includes("apply_patch");
}

/**
 * token_count carries CUMULATIVE totals; the running max is the final tally.
 * Folded separately from response items because it arrives on event_msg lines.
 */
function foldTokenCount(acc: Acc, payload: Record<string, unknown>): void {
  const info = isRecord(payload.info) ? payload.info : undefined;
  if (!info) return;
  const total = isRecord(info.total_token_usage) ? info.total_token_usage : undefined;
  if (total && typeof total.output_tokens === "number" && total.output_tokens > acc.outputTokens) {
    acc.outputTokens = total.output_tokens;
  }
}

function isInjected(text: string): boolean {
  const trimmed = text.trimStart();
  return NON_PROMPT_MARKERS.some((m) => trimmed.startsWith(m) || text.includes(m));
}

function finalize(acc: Acc): SessionSummary {
  const { windows, longestActiveMs } = computeWindows(acc.tss);
  return {
    source: "codex",
    sessionId: acc.sessionId,
    project: projectFromCwd(acc.cwd),
    cwd: acc.cwd,
    gitBranch: acc.gitBranch || undefined,
    start: acc.start,
    end: acc.end,
    activeWindows: windows,
    longestActiveMs,
    models: acc.models,
    userPromptCount: acc.userPromptCount,
    toolCalls: acc.toolCalls,
    editCalls: acc.editCalls,
    thinkingBlocks: acc.thinkingBlocks,
    outputTokens: acc.outputTokens,
    openedInPlanMode: false,
    hadPlanMode: false,
    sidechain: false,
    interrupts: 0,
    prompts: acc.prompts,
  };
}

function fileSessionId(file: string): string {
  const base = file.split("/").pop() ?? file;
  return base.replace(/\.jsonl$/, "");
}
