# PARKED (deferred — promote, never delete)

## v2.next — tool improvement backlog (2026-06-06)
Ranked smallest-effort first. Captured during the v2 design pass.

1. **Derive project from transcript dir when cwd missing** (~30min) — Claude project folders encode the cwd path (`-Users-...-influence`); use it to kill the "unknown · claude" label on longest-session/top-projects.
2. **Cost estimate tile** (~1h) — token usage × current model pricing → "≈ $X on Opus this window". Honest, grounded, high-interest.
3. **Tooling breakdown** (~1h) — which tools (Bash/Edit/Read/Task) + MCPs you lean on most; a small bar card.
4. **Real git LOC + commit-time stats** (~2-3h) — read `git log` per project for true lines shipped + Paxel's "Tuesdays / 11pm commit" beat. Replaces the labeled tool-edit estimate.
5. **Trend over time** (~half day) — persist each run to local JSON history; show "your plan-mode went 0%→12%, steering up". This is the report→profile distinction.
6. **Share-card PNG export** (~half day) — render a 1200×630 "wrapped" card via puppeteer for sharing.
7. **Per-project drill-down** (~half day) — click a project → its own mini-profile.
8. **LLM-enriched insights** (~1h) — optionally let the local sub personalize coaching prose (still grounded, opt-in).
9. **Refactor `insights/rules.ts`** (298 lines, tight) — pull `pct`/`rankDimensions` into a util before adding rule 13.


## Cursor adapter
Captured 2026-06-06 · Why parked: no Cursor data on this machine (`workspaceStorage` absent); different storage (SQLite/leveldb). Cost to revisit: ~half a day for a third adapter.

## Real git LOC per project
Captured 2026-06-06 · Why parked: needs git log per repo, slow, off the transcript path. v0 uses labeled tool-edit estimates. Cost: ~2h.

## Trend-over-time profile
Captured 2026-06-06 · Why parked: needs persisted run history + a synthesis pass. v1. Cost: ~half a day.

## Local comparison cohort ("how you compare to other builders")
Captured 2026-06-06 · Why parked: the whole privacy point is no upload; a local cohort needs seed data. Cost: unknown.

## Ollama / fully-offline narrative
Captured 2026-06-06 · Why parked: own-sub `claude -p` chosen instead. Cost: ~1h if a no-network narrative is ever wanted.
