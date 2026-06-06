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

## v1 — After it works on real data

- Real git LOC per project · trend-over-time (multiple runs) · richer cryptic/steering heuristics.

## v2+ — Aspirational

- Cursor adapter · local comparison cohort · share-card export.
