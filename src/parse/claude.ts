import { EDIT_TOOL_NAMES, INTERRUPT_MARKER, NON_PROMPT_MARKERS } from "../constants.js";
import type { PromptText, SessionSummary } from "./types.js";
import { asString, computeWindows, isRecord, parseTs, projectFromCwd } from "./util.js";
import { findJsonl, readLines } from "./walk.js";

/** Mutable accumulator while folding one session file. */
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
  interrupts: number;
  sidechain: boolean;
  hadPlanMode: boolean;
  firstModeSeen: boolean;
  openedInPlanMode: boolean;
  prompts: PromptText[];
  /** last assistant message id seen — dedupes per-content-block usage repeats. */
  lastAssistantId: string;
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
    interrupts: 0,
    sidechain: false,
    hadPlanMode: false,
    firstModeSeen: false,
    openedInPlanMode: false,
    prompts: [],
    lastAssistantId: "",
    tss: [],
  };
}

/** Synthetic model label Claude writes for system-generated assistant lines. */
const SYNTHETIC_MODEL = "<synthetic>";

/** Stream every Claude session under `dir`, yielding one summary per file. */
export function* iterClaudeSessions(
  dir: string,
  limit = 0,
): Generator<SessionSummary, void, void> {
  const files = findJsonl(dir);
  const capped = limit > 0 ? files.slice(0, limit) : files;
  for (const file of capped) {
    const summary = parseClaudeFile(file);
    if (summary) yield summary;
  }
}

/** Parse one Claude Code `.jsonl` into a SessionSummary. Defensive: bad lines skipped. */
export function parseClaudeFile(file: string): SessionSummary | null {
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
  if (obj.isSidechain === true) acc.sidechain = true;
  if (acc.cwd === "" && typeof obj.cwd === "string") acc.cwd = obj.cwd;
  if (acc.gitBranch === "" && typeof obj.gitBranch === "string") acc.gitBranch = obj.gitBranch;

  const type = asString(obj.type);
  if (type === "assistant") foldAssistant(acc, obj);
  else if (type === "user") foldUser(acc, obj, ts);
  else if (type === "mode" || type === "permission-mode") foldMode(acc, obj);
}

function foldAssistant(acc: Acc, obj: Record<string, unknown>): void {
  const msg = isRecord(obj.message) ? obj.message : undefined;
  if (!msg) return;

  // Claude writes one line per content block (thinking/text/tool_use), each
  // repeating the same usage. Count tokens + model once per message id.
  const id = asString(msg.id);
  const isNewTurn = id === "" || id !== acc.lastAssistantId;
  if (isNewTurn) {
    acc.lastAssistantId = id;
    const usage = isRecord(msg.usage) ? msg.usage : undefined;
    if (usage && typeof usage.output_tokens === "number") acc.outputTokens += usage.output_tokens;
    const speed = usage && typeof usage.speed === "string" ? usage.speed : "";
    const model = asString(msg.model);
    if (model && model !== SYNTHETIC_MODEL) {
      const label = speed === "fast" ? `${model} Fast` : model;
      acc.models[label] = (acc.models[label] ?? 0) + 1;
    }
  }
  if (Array.isArray(msg.content)) foldContentBlocks(acc, msg.content);
}

function foldContentBlocks(acc: Acc, blocks: unknown[]): void {
  for (const b of blocks) {
    if (!isRecord(b)) continue;
    const t = asString(b.type);
    if (t === "thinking") acc.thinkingBlocks++;
    else if (t === "tool_use") {
      acc.toolCalls++;
      if (EDIT_TOOL_NAMES.has(asString(b.name))) acc.editCalls++;
    }
  }
}

function foldUser(acc: Acc, obj: Record<string, unknown>, ts: number): void {
  if (obj.isMeta === true) return;
  const msg = isRecord(obj.message) ? obj.message : undefined;
  if (!msg) return;
  const text = extractUserText(msg.content);
  if (text.includes(INTERRUPT_MARKER)) {
    acc.interrupts++;
    return;
  }
  if (text.trim().length === 0 || isInjected(text)) return;
  // Sidechain user lines are subagent dispatch prompts, not human typing.
  if (acc.sidechain || obj.isSidechain === true) return;
  acc.userPromptCount++;
  acc.prompts.push({ text, ts });
}

function foldMode(acc: Acc, obj: Record<string, unknown>): void {
  const isPlan = modeIsPlan(obj);
  if (isPlan) acc.hadPlanMode = true;
  if (!acc.firstModeSeen) {
    acc.firstModeSeen = true;
    acc.openedInPlanMode = isPlan;
  }
}

/** Concatenate text blocks of a user message; "" for tool-result-only content. */
function extractUserText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const parts: string[] = [];
  for (const b of content) {
    if (isRecord(b) && b.type === "text" && typeof b.text === "string") parts.push(b.text);
  }
  return parts.join("\n");
}

function isInjected(text: string): boolean {
  const trimmed = text.trimStart();
  return NON_PROMPT_MARKERS.some((m) => trimmed.startsWith(m) || text.includes(m));
}

function modeIsPlan(obj: Record<string, unknown>): boolean {
  for (const key of ["mode", "permissionMode", "value", "to", "subtype"]) {
    const v = obj[key];
    if (typeof v === "string" && v.toLowerCase().includes("plan")) return true;
  }
  return false;
}

function finalize(acc: Acc): SessionSummary {
  const { windows, longestActiveMs } = computeWindows(acc.tss);
  return {
    source: "claude",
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
    openedInPlanMode: acc.openedInPlanMode,
    hadPlanMode: acc.hadPlanMode,
    sidechain: acc.sidechain,
    interrupts: acc.interrupts,
    prompts: acc.prompts,
  };
}

function fileSessionId(file: string): string {
  const base = file.split("/").pop() ?? file;
  return base.replace(/\.jsonl$/, "");
}
