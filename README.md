# builder-profile-local

<p align="center">
  <img src="./assets/social-preview.png" alt="Builder Profile — a local-only builder profile from your Claude Code &amp; Codex transcripts" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/jpoindexter/builder-profile-local/releases"><img src="https://img.shields.io/github/v/release/jpoindexter/builder-profile-local?color=4a8cff" alt="Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/jpoindexter/builder-profile-local?color=blue" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A522-339933?logo=node.js&logoColor=white" alt="Node >= 22" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript strict" />
  <img src="https://img.shields.io/badge/tests-passing-brightgreen" alt="Tests passing" />
  <img src="https://img.shields.io/badge/data%20sent%20to%20YC-0%20bytes-success" alt="Zero data sent to YC" />
</p>

> Your "Paxel" builder profile — computed **entirely on your machine**. Reads your Claude Code & Codex transcripts, scores how you build with AI, tells you how to improve, and renders a self-contained HTML report. **Nothing is ever sent to Y Combinator.**

YC's [Paxel](https://paxel.ycombinator.com) is a fun read on how you build with AI — but it ships transcript excerpts through YC's proxy and uploads a scores payload to YC. This is a local rebuild that doesn't: **there is no HTTP client in the code at all.** The only thing that can leave your machine is an optional narrative call to *your own* `claude` / `codex` subscription — and `--no-llm` removes even that.

---

## Quick start

```bash
git clone https://github.com/jpoindexter/builder-profile-local.git
cd builder-profile-local
npm install
npm run profile            # reads ~/.claude + ~/.codex, writes & opens out/profile.html
```

Prefer zero network? Use the strictly-offline path:

```bash
npm run profile -- --no-llm
```

The report opens in your browser automatically. It's a single self-contained HTML file — no server, no assets, works offline.

## What you get

A **Year-in-Review-style** profile (`out/profile.html`) with:

- **Archetype** — Architect / Craftsman / Velocity Machine / Navigator / Product Mind, from your strongest dimension.
- **5 dimensions** — steering, execution, engineering, product instinct, planning (radar + bars, relative to your own strongest).
- **Big-number stats** — most-used model, peak hours & chronotype, max parallel agents, median prompt length, longest *continuous* session, file edits, redirect rate, plan-mode rate, politeness — each with interpretive context.
- **Signature prompts** — your go-to phrase, your biggest crash-out, your most cryptic prompt.
- **How to level up** — ranked, grounded coaching: every point cites a real number from your sessions, with **before/after prompt rewrites** and **copyable reusable-prompt templates**.
- **Narrative** — a short profile written by your own `claude`/`codex` sub (or rule-based templates with `--no-llm`).

## Usage

```
npm run profile -- [options]

  --engine <list>     claude | codex | claude,codex   (default: both)
  --narrative <e>     claude | codex | none            (default: claude)
  --no-llm            alias for --narrative none — ZERO network calls
  --report <v>        v2 | v1   report style           (default: v2)
  --project <name>    only sessions whose repo name includes <name>
  --limit <n>         cap files per engine (fast iteration)
  --out <path>        output HTML path (default: ./out/profile.html)
  --no-open           don't auto-open the report
  --claude-dir <dir>  override ~/.claude/projects
  --codex-dir <dir>   override ~/.codex/sessions
```

## Privacy guarantee (verifiable)

- **No HTTP client exists in the codebase.** `grep -rE "https?://|fetch\(" src/` returns nothing.
- **`--no-llm` returns before any process spawn** — run it under `tcpdump` / Little Snitch and you'll see zero traffic.
- **With narrative on**, the tool prints the *exact* payload it sends to your local `claude`/`codex` (aggregate metrics + a few of your own example prompts — never raw transcripts), so you can audit it. Any failure falls back to the local template.
- Your working tree, `.env` files, and raw transcripts are never read for upload and never leave your machine. No code path references YC.

## How it works

**Streaming fold.** Each transcript file is parsed into a small `SessionSummary`, folded into running aggregates, then discarded — so thousands of sessions never sit resident in memory. Metrics are deterministic; the narrative is the only optional model call.

```
cli.ts
 ├─ parse/      Claude + Codex adapters → normalized SessionSummary
 ├─ metrics/    streaming Aggregator → Metrics, dimension scoring, archetype
 ├─ insights/   deterministic "how to improve" rules → InsightReport
 ├─ narrative/  own-sub prose (audited payload + fallback) | rule-based template
 └─ report/
     ├─ shared/ inline-SVG charts, HTML escaping, formatters
     ├─ v1/     original layout
     └─ v2/     themed Year-in-Review report (default)
```

Planning docs (PRD, roadmap, decisions, backlog) live in [`docs/`](./docs).

## Development

```bash
npm test          # vitest — 44 tests, co-located *.test.ts
npm run typecheck # tsc --noEmit (strict)
```

House rules (enforced): files ≤300 lines, functions ≤50, params ≤4, Zod at boundaries, no `any`, ESM. See [`CLAUDE.md`](./CLAUDE.md).

## Limitations

- **"File edits" is not real LOC** — it counts file-editing tool calls, labeled as an estimate. Real git LOC is on the backlog.
- **Plan-mode** is detected from `permissionMode: "plan"` lines; sessions that never logged one don't count.
- **LLM narratives can occasionally embellish** beyond the numbers; `--no-llm` is the strictly-grounded path. The "How to level up" coaching is always deterministic and grounded.
- **Cursor** isn't supported yet (no local transcript format implemented).

## License

[MIT](./LICENSE) © 2026 Jason Poindexter

---

*Not affiliated with Y Combinator. Inspired by Paxel; built to keep your data on your machine.*
