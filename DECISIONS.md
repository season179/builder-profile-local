# DECISIONS (append-only)

## 2026-06-06 — Privacy model: local compute, own-sub narrative, never YC
**Choice:** All metrics computed on-device. Narrative prose uses Jason's own `claude -p` / `codex exec` subscription. No YC endpoint in any code path. `--no-llm` = zero network.
**Alternatives:** (a) pure rule-based, no LLM ever; (b) local Ollama; (c) replicate YC's proxy.
**Why:** Jason's actual constraint is "don't send my data to YC," not "no LLM ever." His own sub is fine and produces better prose.
**Reversible?** Yes — `--no-llm` and `--engine` switch behavior at runtime.

## 2026-06-06 — Streaming fold over in-memory session array
**Choice:** Parse one transcript file → emit a small `SessionSummary` → fold into running aggregates → discard events. Never hold all sessions/events resident.
**Alternatives:** Build `SessionSummary[]` then map/reduce.
**Why:** ~4,100 files. Folding removes a multi-GB-resident failure class; every metric survives the fold (buckets, capped freq maps, running-best candidates, interval list).
**Reversible?** Yes, but no reason to.

## 2026-06-06 — Self-contained HTML, hand-rolled (no chart lib)
**Choice:** Render `profile.html` with inline CSS + server-generated inline SVG. No runtime chart dependency.
**Alternatives:** Terminal report; React/chart lib.
**Why:** Shareable, looks like Paxel, zero external assets, opens offline. Keeps deps to `zod`.
**Reversible?** Yes.

## 2026-06-06 — No fabricated LOC
**Choice:** Do not invent "lines shipped." Count file-editing tool calls, labeled "est. from tool edits." Real git LOC parked to v1.
**Why:** Honest reporting. Transcripts don't contain reliable LOC.
**Reversible?** Yes (v1 git integration).
