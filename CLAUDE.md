# CLAUDE.md — builder-profile-local

Project guidance for Claude Code sessions in this repo. The user's global rules still apply; this adds repo-specific context.

## What this is

A local CLI that reads Claude Code & Codex transcripts and renders an HTML "builder profile" — the Paxel idea, but **everything is computed on-device and nothing is ever sent to Y Combinator**.

## The one invariant (never break this)

**No network egress.** There is deliberately **no HTTP client anywhere** in `src/`. The only outbound calls are:
- spawning the user's own `claude` / `codex` CLI for narrative prose (gated behind `--narrative`, never with `--no-llm`), and
- `open`/`xdg-open`/`start` to launch the report in a browser.

Before adding any dependency or code that makes a network request, stop — that breaks the core promise. `--no-llm` must stay provably offline (returns before any spawn). No `ycombinator`/`paxel`/upload endpoint, ever.

## Stack & commands

- Node ≥22, TypeScript (strict), ESM. Runtime dep: `zod` only. Dev: `tsx`, `vitest`, `typescript`.
- `npm run profile -- [flags]` — run the CLI (`tsx src/cli.ts`).
- `npm test` — Vitest (44 tests, co-located `*.test.ts`).
- `npm run typecheck` — `tsc --noEmit`.

## Architecture (data flow)

`cli.ts` → parse (`parse/{claude,codex}.ts` → `SessionSummary`) → fold (`metrics/aggregate.ts`, streaming, never holds all sessions) → `Metrics` → `insights/` (coaching) + `narrative/` (prose) + `report/` (HTML) → `out/profile.html`.

- `src/parse/` — transcript adapters → normalized `SessionSummary` (the contract in `parse/types.ts`). Defensive: bad lines skipped, never throw.
- `src/metrics/` — `Aggregator` folds summaries into `Metrics`; `dimensions.ts` scores 5 relative dimensions + archetype.
- `src/insights/` — deterministic "how to improve" rules → `InsightReport`. **Grounded, never fabricated** — every insight cites a real metric.
- `src/narrative/` — `llm.ts` (own-sub prose, with audited payload + graceful fallback) and `templates.ts` (rule-based, zero network).
- `src/report/shared/` (charts/escape/format), `report/v1/`, `report/v2/` (default, themed). `cli` picks via `--report`.
- `docs/` — planning artifacts (PRD, ROADMAP, DECISIONS, PARKED, ERRORS). Read these for intent.

## Conventions

- Files ≤300 lines, functions ≤50, params ≤4 (options object + zod past that). Run the size check before committing.
- Zod at boundaries (config, LLM response). No `any` — `unknown` + narrowing. ESM `.js` import extensions.
- Pure functions for metrics/report (no I/O, no `Date.now` inside renderers — `generatedAt` is passed in). Side effects only in `cli.ts` and `narrative/llm.ts`.
- **Honest output**: never invent numbers (e.g. "lines shipped" is a labeled tool-edit estimate, not real LOC). HTML-escape every user-derived string.

## Verifying the report

The report uses inline JS (count-up, scroll-reveal). When checking it in a headless browser, render on a **real load** and read live values — don't force `.reveal`/`data-count` to final state, or you'll mask a broken script.
