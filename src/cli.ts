import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs, type Options } from "./config.js";
import { buildInsightReport } from "./insights/compute.js";
import { Aggregator } from "./metrics/aggregate.js";
import type { Metrics } from "./metrics/types.js";
import { parseClaudeFile } from "./parse/claude.js";
import { parseCodexFile } from "./parse/codex.js";
import type { SessionSummary } from "./parse/types.js";
import { findJsonl } from "./parse/walk.js";
import { generateNarrative } from "./narrative/llm.js";
import { renderHtml } from "./report/v1/html.js";
import { renderHtmlV2 } from "./report/v2/html.js";

type ParseFn = (file: string) => SessionSummary | null;

interface Ingested {
  seen: number;
  failed: number;
  added: number;
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  out(`\n  builder-profile — reading your local transcripts.`);
  out(`  Everything is computed on this machine. Nothing is sent to YC.\n`);

  const agg = new Aggregator();
  let failed = 0;

  if (opts.engines.includes("claude")) {
    const r = ingest(findJsonl(opts.claudeDir), parseClaudeFile, agg, opts);
    failed += r.failed;
    out(`  Claude Code: ${r.added} sessions parsed (${r.seen} files, ${r.failed} skipped).`);
  }
  if (opts.engines.includes("codex")) {
    const r = ingest(findJsonl(opts.codexDir), parseCodexFile, agg, opts);
    failed += r.failed;
    out(`  Codex:       ${r.added} sessions parsed (${r.seen} files, ${r.failed} skipped).`);
  }

  const metrics = agg.finalize(Date.now(), failed);
  if (metrics.totals.sessions === 0) {
    out(`\n  No sessions matched. Check --engine / --project / --claude-dir.\n`);
    process.exitCode = 1;
    return;
  }

  out(`\n  Generating narrative via: ${opts.narrative}${opts.narrative === "none" ? " (no network)" : " (your own sub — never YC)"}`);
  const narrative = await generateNarrative(metrics, opts.narrative);
  const insights = buildInsightReport(metrics);

  const html = opts.report === "v2"
    ? renderHtmlV2(metrics, narrative, insights)
    : renderHtml(metrics, narrative);
  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  fs.writeFileSync(opts.out, html, "utf8");

  summary(metrics, narrative.source, opts.out);
  if (opts.open) openInBrowser(opts.out);
}

function ingest(files: string[], parse: ParseFn, agg: Aggregator, opts: Options): Ingested {
  const list = opts.limit > 0 ? files.slice(0, opts.limit) : files;
  const needle = opts.project?.toLowerCase();
  let failed = 0;
  let added = 0;
  for (const file of list) {
    const s = parse(file);
    if (!s) {
      failed++;
      continue;
    }
    if (needle && !s.project.toLowerCase().includes(needle)) continue;
    agg.add(s);
    added++;
  }
  return { seen: list.length, failed, added };
}

function summary(m: Metrics, narrativeSource: string, outPath: string): void {
  const top = m.models[0];
  out(`\n  ─────────────────────────────────────────────`);
  out(`  Archetype:     ${m.archetype.name}`);
  if (top) out(`  Top model:     ${top.label} (${pct(top.share)} of sessions)`);
  out(`  Chronotype:    ${m.chronotype.label} (peak ${hour12(m.chronotype.peakHour)})`);
  out(`  Plan mode:     ${pct(m.planMode.openedRate)} of Claude sessions open in plan`);
  out(`  Max parallel:  ${m.parallel.max} agents`);
  out(`  Sessions:      ${m.totals.sessions} across ${m.totals.projects} projects`);
  out(`  Narrative:     ${narrativeSource}`);
  out(`  ─────────────────────────────────────────────`);
  out(`\n  ✓ Wrote ${outPath}\n`);
}

/** Open the report in the default browser, cross-platform. Non-fatal on failure. */
function openInBrowser(file: string): void {
  const platform = process.platform;
  const cmd = platform === "darwin" ? "open" : platform === "win32" ? "start" : "xdg-open";
  const args = platform === "win32" ? ["", file] : [file];
  execFile(cmd, args, { shell: platform === "win32" }, (err) => {
    if (err) out(`  (could not auto-open; open ${file} manually)`);
  });
}

function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function hour12(h: number): string {
  const period = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${period}`;
}

function out(line: string): void {
  process.stdout.write(`${line}\n`);
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`\n  Error: ${msg}\n`);
  process.exitCode = 1;
});
