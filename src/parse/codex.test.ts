import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parseCodexFile } from "./codex.js";

/** Synthetic Codex JSONL lines, one per array entry. */
const LINES: ReadonlyArray<Record<string, unknown>> = [
  {
    type: "session_meta",
    timestamp: "2025-09-19T21:12:08.700Z",
    payload: {
      id: "sess-abc",
      cwd: "/Users/x/Documents/GitHub/ClearGen",
      git: { branch: "main" },
      cli_version: "0.39.0",
    },
  },
  {
    type: "turn_context",
    timestamp: "2025-09-19T21:12:08.770Z",
    payload: { cwd: "/Users/x/Documents/GitHub/ClearGen", model: "gpt-5-codex", effort: "high" },
  },
  // Injected context arriving as a user_message — must NOT be counted.
  {
    type: "event_msg",
    timestamp: "2025-09-19T21:12:08.771Z",
    payload: { type: "user_message", message: "<environment_context>\n  <cwd>/x</cwd>\n</environment_context>" },
  },
  // The real human prompt.
  {
    type: "event_msg",
    timestamp: "2025-09-19T21:12:08.780Z",
    payload: { type: "user_message", message: "audit the design system please" },
  },
  // Cumulative token usage — first reading.
  {
    type: "event_msg",
    timestamp: "2025-09-19T21:12:09.000Z",
    payload: { type: "token_count", info: { total_token_usage: { output_tokens: 100 } } },
  },
  // A reasoning block.
  {
    type: "response_item",
    timestamp: "2025-09-19T21:12:09.100Z",
    payload: { type: "reasoning", summary: [], content: null },
  },
  // A file-editing tool call.
  {
    type: "response_item",
    timestamp: "2025-09-19T21:12:09.200Z",
    payload: { type: "function_call", name: "apply_patch", arguments: "{}", call_id: "c1" },
  },
  // A non-edit tool call.
  {
    type: "response_item",
    timestamp: "2025-09-19T21:12:09.300Z",
    payload: { type: "function_call", name: "shell", arguments: "{\"cmd\":\"ls\"}", call_id: "c2" },
  },
  // A real Codex edit: routed through shell with apply_patch inside the arguments.
  {
    type: "response_item",
    timestamp: "2025-09-19T21:12:09.350Z",
    payload: {
      type: "function_call",
      name: "shell",
      arguments: "{\"command\":[\"apply_patch\",\"*** Begin Patch\"]}",
      call_id: "c3",
    },
  },
  // Cumulative token usage — later, higher reading. MAX, not sum.
  {
    type: "event_msg",
    timestamp: "2025-09-19T21:12:10.000Z",
    payload: { type: "token_count", info: { total_token_usage: { output_tokens: 250 } } },
  },
];

let dir: string;
let file: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-test-"));
  file = path.join(dir, "rollout.jsonl");
  const body = LINES.map((l) => JSON.stringify(l)).join("\n");
  fs.writeFileSync(file, body, "utf8");
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("parseCodexFile", () => {
  it("derives the project name from the session cwd", () => {
    const s = parseCodexFile(file);
    expect(s?.project).toBe("ClearGen");
  });

  it("tallies the per-turn model and marks the source as codex", () => {
    const s = parseCodexFile(file);
    expect(s?.source).toBe("codex");
    expect(s?.models).toEqual({ "gpt-5-codex": 1 });
  });

  it("counts only the real human prompt, not the injected environment_context", () => {
    const s = parseCodexFile(file);
    expect(s?.userPromptCount).toBe(1);
    expect(s?.prompts).toHaveLength(1);
    expect(s?.prompts[0]?.text).toBe("audit the design system please");
  });

  it("counts both a named apply_patch and apply_patch-in-args as edits, but not plain shell", () => {
    const s = parseCodexFile(file);
    expect(s?.toolCalls).toBe(3);
    expect(s?.editCalls).toBe(2);
  });

  it("takes the cumulative MAX of output_tokens, never the sum", () => {
    const s = parseCodexFile(file);
    expect(s?.outputTokens).toBe(250);
  });

  it("counts reasoning blocks as thinking and fills git branch + timestamps", () => {
    const s = parseCodexFile(file);
    expect(s?.thinkingBlocks).toBe(1);
    expect(s?.gitBranch).toBe("main");
    expect(s?.start).toBeGreaterThan(0);
    expect(s?.end).toBeGreaterThan(s?.start ?? 0);
  });

  it("returns null when no lines parse", () => {
    const empty = path.join(dir, "empty.jsonl");
    fs.writeFileSync(empty, "not json\n{bad}\n", "utf8");
    expect(parseCodexFile(empty)).toBeNull();
  });
});
