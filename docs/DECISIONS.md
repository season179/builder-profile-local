# DECISIONS (append-only)

## 2026-06-06 — Privacy model: local compute, own-sub narrative, never YC
**Choice:** All metrics computed on-device. Narrative prose uses Jason's own `claude -p` / `codex exec` subscription. No YC endpoint in any code path. `--no-llm` = zero network.
**Alternatives:** (a) pure rule-based, no LLM ever; (b) local Ollama; (c) replicate YC's proxy.
**Why:** Jason's actual constraint is "don't send my data to YC," not "no LLM ever." His own sub is fine and produces better prose.
**Reversible?** Yes — `--no-llm` and `--engine` switch behavior at runtime.

## 2026-06-06 — Streaming fold over in-memory session array
**Choice:** Parse one transcript file → emit a small `SessionSummary` → fold into running aggregates → discard events. Never hold all sessions/events resident.
**Alternatives:** Build `SessionSummary[]` then map/reduce.
**Why:** thousands of transcript files. Folding removes a multi-GB-resident failure class; every metric survives the fold (buckets, capped freq maps, running-best candidates, interval list).
**Reversible?** Yes, but no reason to.

## 2026-06-06 — Self-contained HTML, hand-rolled (no chart lib)
**Choice:** Render `profile.html` with inline CSS + server-generated inline SVG. No runtime chart dependency.
**Alternatives:** Terminal report; React/chart lib.
**Why:** Shareable, looks like Paxel, zero external assets, opens offline. Keeps deps to `zod`.
**Reversible?** Yes.

## 2026-06-06 — v2 is additive; v1 renderer kept
**Choice:** Build v2 as new modules (`src/insights/`, `src/report/v2/`) + a `--report v1|v2` flag (default v2). Do not delete or overwrite the v1 renderer. Commit + push to GitHub after each step as undo points.
**Alternatives:** Replace v1 in place.
**Why:** Jason asked explicitly not to overwrite, to start a v2, and to push constantly so we can undo. Keeping v1 is a free fallback.
**Reversible?** Yes — `--report v1` and git history.

## 2026-06-06 — Insights are deterministic, not LLM-generated
**Choice:** The "how to improve" insights are rule-based, each citing a real metric, with before/after prompt rewrites drawn from templates + the user's own surfaced prompts. LLM stays on narrative prose only.
**Why:** Honest reporting (Jason's #1 rule). Coaching that invents numbers is worse than useless. Deterministic = auditable + grounded.
**Reversible?** Yes — could add optional LLM enrichment later.

## 2026-06-06 — v2 visual direction: Year-in-Review × data-studio dark
**Choice:** Near-black canvas, oversized display numerals as the hero of each stat, bento hierarchy, mono uppercase labels, one electric accent + one warm highlight, subtle motion (reduced-motion gated). Sourced from refero (Fey, Datalands, AngelList) + mobbin recap screens (Goodreads/Spotify/Gentler Streak/Hyundai Card).
**Why:** A "builder profile" is a personal recap — it should feel like Spotify Wrapped for how you code, not a generic admin dashboard. Big-number KPI tiles match the data-viz skill's guidance.
**Reversible?** Yes — tokens isolate the look.

## 2026-06-06 — No fabricated LOC
**Choice:** Do not invent "lines shipped." Count file-editing tool calls, labeled "est. from tool edits." Real git LOC parked to v1.
**Why:** Honest reporting. Transcripts don't contain reliable LOC.
**Reversible?** Yes (v1 git integration).
