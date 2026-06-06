# builder-profile-local

Your "Paxel" builder profile — computed **entirely on your machine**. Reads your Claude Code & Codex transcripts, scores how you build with AI, and writes a self-contained HTML report. **Nothing is ever sent to Y Combinator.**

This is a local rebuild of YC's Paxel. Paxel ships transcript excerpts through YC's proxy and uploads a scores payload to YC. This doesn't: there is no HTTP client in the code at all. The only thing that can leave your machine is an optional narrative call to *your own* `claude` / `codex` subscription — and `--no-llm` removes even that.

## What you get

A `profile.html` with: archetype, 5 dimension scores (steering, execution, engineering, product, planning), model usage, chronotype + peak hour, plan-mode rate, prompt-length, max parallel agents, politeness, steering/redirect rate, longest *continuous* session, busiest weekday, your go-to phrase, biggest crash-out, most cryptic prompt, and a narrative profile + growth edge.

**v2 (default)** adds a Year-in-Review aesthetic — big-number bento tiles with interpretive context — and a **"How to level up"** section: ranked, grounded coaching that cites your real numbers, each with a before/after prompt rewrite and a copyable reusable-prompt template. Pass `--report v1` for the original layout.

## Run it

```bash
npm install
npm run profile                 # both engines, narrative via your own claude sub, opens the HTML
npm run profile -- --no-llm     # zero network: rule-based narrative, nothing leaves the machine
```

### Options

```
--engine <list>     claude | codex | claude,codex   (default: both)
--narrative <e>     claude | codex | none            (default: claude)
--no-llm            alias for --narrative none — ZERO network calls
--report <v>        v2 | v1   report style           (default: v2)
--project <name>    only sessions whose repo name includes <name>
--limit <n>         cap files per engine (fast iteration)
--out <path>        output HTML path (default: ./profile.html)
--no-open           don't auto-open the report
--claude-dir <dir>  override ~/.claude/projects
--codex-dir <dir>   override ~/.codex/sessions
```

## Privacy guarantee (verifiable)

- **No HTTP client exists in the codebase** — grep `src/` for `http`, `fetch`, `ycombinator`: nothing.
- **`--no-llm` returns before any process spawn** — run it under `tcpdump`/Little Snitch and you'll see zero traffic.
- **With narrative on**, the tool prints the *exact* payload it sends to your local `claude`/`codex` (aggregates + a few of your own example prompts — never raw transcripts), so you can audit it. Any failure falls back to the local template.
- Your working tree, `.env` files, and raw transcripts are never read for upload and never leave your machine.

## How it works

Streaming fold: each transcript file is parsed into a small `SessionSummary`, folded into running aggregates, then discarded — so ~4,000 sessions never sit resident. Metrics are deterministic; the narrative is the only optional model call.

- `src/parse/` — Claude & Codex adapters → normalized `SessionSummary`
- `src/metrics/` — streaming aggregator, dimension scoring, archetype
- `src/narrative/` — local-sub narrative + rule-based template fallback
- `src/report/` — self-contained HTML (inline CSS + SVG, no external assets)

## Limitations

- "Lines shipped" is **not** faked — only file-editing tool calls are counted (labeled as estimates). Real git LOC is parked.
- Plan-mode is detected from `permissionMode: "plan"` lines; if a session never logged one, it doesn't count.
- LLM narratives can occasionally embellish beyond the numbers; `--no-llm` is the strictly-grounded path.
- Cursor isn't supported (no local data on this machine).

## Dev

```bash
npm test          # vitest (38 tests)
npm run typecheck # tsc --noEmit
```
