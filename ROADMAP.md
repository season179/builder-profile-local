# ROADMAP

## v0 — Shippable to one user (Jason)

Ordered slices. One end-to-end before the next.

1. **Scaffold + contract** — package, tsconfig, planning docs, `SessionSummary` type. ✅
2. **Claude parser (streaming)** — `~/.claude/projects/**/*.jsonl` → `SessionSummary`, defensive Zod. Validate on ONE project.
3. **Aggregator + core metrics** — fold summaries: models, chronotype, plan-mode, prompt length, parallel agents, politeness, steering, longest run, weekday, go-to phrase, crash-out, cryptic.
4. **Dimensions + archetype** — transparent per-dimension formula, argmax archetype.
5. **HTML report** — self-contained `profile.html`, Paxel-style cards + inline SVG.
6. **Codex parser** — second adapter into the same `SessionSummary`.
7. **Narrative layer** — `claude -p` / `codex exec` with printed payload; `--no-llm` template fallback.
8. **Tests** — pure metric fns + dimension scoring (Vitest).

## v2 — Design-led, informative, actionable (in progress, 2026-06-06)

Goal: restyle the output to be dynamic + informative, add "how to improve" coaching, streamline. **v1 stays intact** — v2 is additive (new modules, `--report v2` default).

1. **Insights engine** (`src/insights/`) — ranked, grounded "how to improve" with before/after prompt rewrites + copyable templates. ← headline feature.
2. **v2 themed report** (`src/report/v2/`) — Year-in-Review aesthetic (Fey × Datalands × AngelList from refero; Goodreads/Spotify/Gentler-Streak recap pattern from mobbin): near-black canvas, oversized "one-big-number" tiles, bento hierarchy, mono technical labels, restrained electric + warm accents, subtle scroll/count-up motion (reduced-motion gated), share moment.
3. **Interpretive context** per metric (Hyundai-Card "N more than average" framing).
4. **CLI** `--report v1|v2` (default v2); reuse v1 chart logic, restyle via tokens.
5. Streamline fixes (unknown-project label, parallel framing) + tests.

## v1 — After it works on real data

- Real git LOC per project · trend-over-time (multiple runs) · richer cryptic/steering heuristics.

## v2+ — Aspirational

- Cursor adapter · local comparison cohort · share-card export.
