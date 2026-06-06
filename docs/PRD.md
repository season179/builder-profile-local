# PRD — builder-profile-local

**One-liner:** A local CLI that reads your Claude Code & Codex transcripts and renders a "builder profile" (the Paxel idea) — computed entirely on your machine, with **nothing ever sent to Y Combinator**.

## Problem

YC's Paxel tool produces a fun, useful read on how you build with AI — but it ships transcript excerpts through YC's proxy and uploads a scores/narratives payload to YC. I want the insight without handing my data to a third party.

## User

One person (Jason). Runs it on his own machine against his own sessions.

## v0 done criteria — ALL MET (2026-06-06)

- [x] One command parses `~/.claude/projects/**/*.jsonl` and `~/.codex/sessions/**/*.jsonl`. (thousands of sessions, 0 skipped)
- [x] Computes deterministic metrics: model usage, chronotype/peak hour, plan-mode rate, prompt-length distribution, max parallel agents, politeness count, steering/redirect rate, longest *continuous* session, busiest weekday, go-to phrase, crash-out, cryptic prompt.
- [x] Scores 5 dimensions by a transparent formula, normalized relative to the user; archetype keyed on the strongest dimension.
- [x] Renders a self-contained `profile.html` (inline CSS/SVG, opens in a browser, XSS-safe).
- [x] Narrative prose generated via the user's **own** `claude -p` / `codex exec` sub — or rule-based templates with `--no-llm`. (Real LLM path verified.)
- [x] `--no-llm` makes **zero network calls** — returns before any spawn; no HTTP client exists in the codebase. No YC endpoint anywhere.
- [x] Honest reporting: never fabricates "lines shipped"; tool-edit counts labeled as estimates.

## In scope (v0)

Claude Code + Codex JSONL parsing · deterministic metrics · 5 dimensions · archetype · HTML report · optional local-sub narrative.

## Out of scope (→ PARKED)

Cursor support · cross-machine aggregation · trend-over-time profile · comparison to other builders · real git LOC counting · web upload of any kind.

## Constraints

Node ≥22, ESM, TypeScript strict, Zod at boundaries. Minimal deps (zod only at runtime). Read-only on transcripts. macOS paths by default.

## Non-goals

Not a YC clone-for-distribution. Not multi-user. Not a service.
