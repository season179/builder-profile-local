import os from "node:os";
import path from "node:path";
import { z } from "zod";

/** Validated runtime options. Parsed once, at startup, fail fast. */
export const OptionsSchema = z.object({
  /** Which transcript engines to read. */
  engines: z.array(z.enum(["claude", "codex"])).default(["claude", "codex"]),
  /** Filter to sessions whose project basename includes this (case-insensitive). */
  project: z.string().optional(),
  /** Cap files parsed per engine (for fast iteration). 0 = no cap. */
  limit: z.number().int().nonnegative().default(0),
  /** Output HTML path. Defaults to ./out/profile.html (a clean, gitignored dir). */
  out: z.string().default(path.resolve("out", "profile.html")),
  /** Narrative engine. "none" = rule-based templates, zero network. */
  narrative: z.enum(["claude", "codex", "none"]).default("claude"),
  /** Report renderer. v2 = themed Year-in-Review + insights; v1 = original. */
  report: z.enum(["v1", "v2"]).default("v2"),
  /** Open the HTML when done (macOS `open`). */
  open: z.boolean().default(true),
  claudeDir: z.string(),
  codexDir: z.string(),
});

export type Options = z.infer<typeof OptionsSchema>;

const HOME = os.homedir();
const DEFAULT_CLAUDE_DIR = path.join(HOME, ".claude", "projects");
const DEFAULT_CODEX_DIR = path.join(HOME, ".codex", "sessions");

/** Parse argv (after `node cli.ts`) into validated Options. */
export function parseArgs(argv: readonly string[]): Options {
  const raw: Record<string, unknown> = {
    claudeDir: DEFAULT_CLAUDE_DIR,
    codexDir: DEFAULT_CODEX_DIR,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = (): string => {
      const v = argv[i + 1];
      if (v === undefined) throw new Error(`Missing value for ${arg}`);
      i++;
      return v;
    };
    switch (arg) {
      case "--no-llm":
        raw.narrative = "none";
        break;
      case "--engine": // claude | codex | claude,codex
        raw.engines = next().split(",").map((s) => s.trim());
        break;
      case "--narrative":
        raw.narrative = next();
        break;
      case "--report":
        raw.report = next();
        break;
      case "--project":
        raw.project = next();
        break;
      case "--limit":
        raw.limit = Number(next());
        break;
      case "--out":
        raw.out = path.resolve(next());
        break;
      case "--no-open":
        raw.open = false;
        break;
      case "--claude-dir":
        raw.claudeDir = path.resolve(next());
        break;
      case "--codex-dir":
        raw.codexDir = path.resolve(next());
        break;
      case "--help":
      case "-h":
        printHelp();
        process.exit(0);
        break;
      default:
        throw new Error(`Unknown flag: ${arg}. Run --help.`);
    }
  }

  return OptionsSchema.parse(raw);
}

function printHelp(): void {
  process.stdout.write(
    `builder-profile — local builder profile from Claude Code & Codex transcripts.\n\n` +
      `Everything is computed on your machine. Nothing is ever sent to YC.\n\n` +
      `Usage: npm run profile -- [options]\n\n` +
      `  --engine <list>     claude | codex | claude,codex   (default: both)\n` +
      `  --project <name>    only sessions whose repo name includes <name>\n` +
      `  --limit <n>         cap files per engine (fast iteration)\n` +
      `  --narrative <e>     claude | codex | none            (default: claude)\n` +
      `  --no-llm            alias for --narrative none (ZERO network calls)\n` +
      `  --report <v>        v2 | v1   report style           (default: v2)\n` +
      `  --out <path>        output HTML path (default: ./out/profile.html)\n` +
      `  --no-open           do not open the HTML when done\n` +
      `  --claude-dir <dir>  override ~/.claude/projects\n` +
      `  --codex-dir <dir>   override ~/.codex/sessions\n`,
  );
}
