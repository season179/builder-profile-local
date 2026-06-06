import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { z } from "zod";
import type { Metrics } from "../metrics/types.js";
import { buildTemplateNarrative } from "./templates.js";
import type { Narrative } from "./types.js";

const execFileAsync = promisify(execFile);

type Engine = "claude" | "codex" | "none";

/** Hard wall-clock cap for the local CLI call. */
const CLI_TIMEOUT_MS = 120_000;

/** The strict JSON shape we ask the model to return. */
const LlmNarrativeSchema = z.object({
  archetypeTitle: z.string().min(1),
  summary: z.string().min(1),
  decisionPatterns: z.array(z.string().min(1)).length(3),
  growthEdge: z.array(z.string().min(1)).min(2).max(3),
});

/** Envelope that `claude -p --output-format json` prints. We only need `result`. */
const ClaudeEnvelopeSchema = z.object({ result: z.string() });

/** Compact, transcript-free prompt: aggregates + a few already-surfaced examples. */
function buildPrompt(metrics: Metrics): string {
  const payload = {
    archetype: metrics.archetype,
    dimensions: metrics.dimensions,
    topModels: metrics.models.slice(0, 3),
    chronotype: { label: metrics.chronotype.label, peakHour: metrics.chronotype.peakHour },
    weekdayBusiest: metrics.weekday.busiest,
    planMode: metrics.planMode,
    promptLength: metrics.promptLength,
    steering: metrics.steering,
    politeness: metrics.politeness,
    parallel: metrics.parallel,
    totals: metrics.totals,
    examplePrompts: {
      goToPhrase: metrics.goToPhrase?.phrase ?? null,
      crashOut: metrics.crashOut?.text ?? null,
      cryptic: metrics.cryptic?.text ?? null,
    },
  };
  return [
    "You are profiling how a developer works, from aggregate metrics only.",
    "Write a tasteful, specific second-person profile. Ground every claim in the numbers below.",
    "Make NO claim that is not present in the METRICS payload — do not infer input types",
    "(screenshots, voice), tools, workflows, or intent. If the numbers don't support a",
    "claim, don't make it. Quote real figures.",
    "",
    "Return STRICT JSON and nothing else, with exactly these keys:",
    '{"archetypeTitle": string, "summary": string (2-3 sentences),',
    ' "decisionPatterns": string[] (exactly 3), "growthEdge": string[] (2 or 3)}',
    "",
    "METRICS:",
    JSON.stringify(payload, null, 2),
  ].join("\n");
}

/** Print exactly what leaves the editor, so the user can audit it. Never YC. */
function announce(engine: Exclude<Engine, "none">, prompt: string): void {
  process.stdout.write(`→ Sending aggregates to your local ${engine} sub (never YC):\n`);
  process.stdout.write(`${prompt}\n`);
}

/** Strip a ```json … ``` (or bare ```) fence if the model wrapped its JSON. */
function stripFences(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return (fence?.[1] ?? text).trim();
}

/** Pull the first balanced {…} object out of arbitrary text. */
function firstJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/** Parse JSON, returning the value or null (never throws). */
function tryParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Get the assistant's raw text from a claude JSON envelope (or the raw stdout). */
function claudeResultText(stdout: string): string {
  const env = ClaudeEnvelopeSchema.safeParse(tryParse(stdout));
  return env.success ? env.data.result : stdout;
}

/** Validate the model's JSON object and map it onto a Narrative. */
function toNarrative(raw: unknown, source: "claude" | "codex"): Narrative | null {
  const parsed = LlmNarrativeSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    archetypeTitle: parsed.data.archetypeTitle,
    summary: parsed.data.summary,
    decisionPatterns: parsed.data.decisionPatterns,
    growthEdge: parsed.data.growthEdge,
    source,
  };
}

/** Extract + validate the model's JSON from already-unwrapped assistant text. */
function narrativeFromText(text: string, source: "claude" | "codex"): Narrative | null {
  const stripped = stripFences(text);
  const direct = toNarrative(tryParse(stripped), source);
  if (direct) return direct;
  const obj = firstJsonObject(stripped);
  return obj ? toNarrative(tryParse(obj), source) : null;
}

/** CLI argv per engine. Both run non-interactively and print the final message. */
function cliArgs(engine: "claude" | "codex", prompt: string): readonly string[] {
  if (engine === "claude") return ["-p", prompt, "--output-format", "json"];
  return ["exec", prompt];
}

/** Run the local CLI, returning assistant text, or null on any failure. */
async function runCli(engine: "claude" | "codex", prompt: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(engine, [...cliArgs(engine, prompt)], {
      timeout: CLI_TIMEOUT_MS,
      maxBuffer: 8 * 1024 * 1024,
    });
    return engine === "claude" ? claudeResultText(stdout) : stdout;
  } catch {
    return null;
  }
}

/**
 * Build the narrative. `engine === "none"` returns the pure template with zero
 * network. Otherwise the compact aggregate prompt is printed and sent to the
 * user's own local CLI; any failure falls back to the template. Never throws.
 */
export async function generateNarrative(metrics: Metrics, engine: Engine): Promise<Narrative> {
  if (engine === "none") return buildTemplateNarrative(metrics);

  const prompt = buildPrompt(metrics);
  announce(engine, prompt);

  const text = await runCli(engine, prompt);
  if (text === null) {
    process.stdout.write(`⚠ ${engine} CLI failed — using the local template narrative.\n`);
    return buildTemplateNarrative(metrics);
  }

  const narrative = narrativeFromText(text, engine);
  if (narrative === null) {
    process.stdout.write(`⚠ ${engine} returned unparseable JSON — using the local template narrative.\n`);
    return buildTemplateNarrative(metrics);
  }
  return narrative;
}
