/** v2 visual system — near-black data-studio dark, OKLCH tokens, big-number scale.
 *  Direction: Fey × Datalands × AngelList (refero) + Year-in-Review recap (mobbin). */

export const REPORT_CSS_V2 = `
:root {
  --canvas: oklch(0.155 0.012 265);
  --surface: oklch(0.196 0.014 265);
  --surface-2: oklch(0.232 0.016 265);
  --border: oklch(0.34 0.02 265 / 0.55);
  --border-soft: oklch(0.34 0.02 265 / 0.30);
  --ink: oklch(0.975 0 0);
  --ink-mid: oklch(0.74 0.012 265);
  --ink-low: oklch(0.58 0.015 265);
  --accent: oklch(0.74 0.16 248);
  --accent-soft: oklch(0.74 0.16 248 / 0.16);
  --warm: oklch(0.80 0.15 64);
  --warm-soft: oklch(0.80 0.15 64 / 0.18);
  --good: oklch(0.78 0.15 155);
  --radius: 18px;
  --gap: 18px;
  --maxw: 1120px;
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif;
}
* { box-sizing: border-box; }
html { color-scheme: dark; }
body {
  margin: 0; background: var(--canvas); color: var(--ink);
  font-family: var(--sans); line-height: 1.5;
  -webkit-font-smoothing: antialiased; font-feature-settings: "ss01";
  background-image:
    radial-gradient(900px 500px at 78% -8%, oklch(0.74 0.16 248 / 0.10), transparent 60%),
    radial-gradient(700px 460px at 8% 4%, oklch(0.80 0.15 64 / 0.06), transparent 55%);
  background-attachment: fixed;
}
.wrap { max-width: var(--maxw); margin: 0 auto; padding: clamp(20px, 4vw, 56px) clamp(16px, 4vw, 40px) 80px; }
.eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--ink-low); margin: 0 0 10px; }
.num { font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }

/* hero */
.hero { position: relative; padding: clamp(28px, 5vw, 56px); border: 1px solid var(--border); border-radius: 26px;
  background: linear-gradient(160deg, var(--surface-2), var(--surface)); overflow: hidden; }
.hero::after { content: ""; position: absolute; inset: 0; background: radial-gradient(600px 280px at 88% 0%, var(--accent-soft), transparent 70%); pointer-events: none; }
.hero h1 { position: relative; margin: 6px 0 14px; font-size: clamp(40px, 8vw, 84px); line-height: 0.98; letter-spacing: -0.035em; font-weight: 800; }
.hero .blurb { position: relative; max-width: 60ch; font-size: clamp(15px, 1.6vw, 18px); color: var(--ink-mid); margin: 0 0 22px; }
.hero .summary { position: relative; max-width: 64ch; color: var(--ink); font-size: 16px; }
.hero-stats { position: relative; display: flex; flex-wrap: wrap; gap: 28px; margin-top: 26px; padding-top: 22px; border-top: 1px solid var(--border-soft); }
.hero-stats div { display: flex; flex-direction: column; }
.hero-stats .k { font-family: var(--mono); font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-low); }
.hero-stats .v { font-size: 22px; font-weight: 700; }

/* opportunity banner */
.opportunity { display: flex; gap: 16px; align-items: flex-start; margin: var(--gap) 0; padding: 18px 22px; border: 1px solid var(--warm); border-radius: var(--radius);
  background: linear-gradient(180deg, var(--warm-soft), transparent); }
.opportunity .badge { font-family: var(--mono); font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--warm); padding-top: 3px; white-space: nowrap; }
.opportunity p { margin: 0; font-size: 17px; font-weight: 600; }

/* bento grid */
.grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: var(--gap); margin-top: var(--gap); }
.card { grid-column: span 4; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface);
  padding: 22px; min-width: 0; transition: border-color .25s ease, transform .25s ease; }
.card:hover { border-color: oklch(0.5 0.05 248 / 0.6); }
.card.span6 { grid-column: span 6; }
.card.span8 { grid-column: span 8; }
.card.span12 { grid-column: span 12; }
.card h2 { font-family: var(--mono); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-low); margin: 0 0 14px; font-weight: 600; }
.stat .big { font-size: clamp(38px, 5vw, 56px); font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
.stat .unit { font-size: 18px; color: var(--ink-mid); font-weight: 600; margin-left: 4px; }
.stat .ctx { margin: 12px 0 0; color: var(--ink-mid); font-size: 13.5px; }
.stat .ctx b { color: var(--ink); font-weight: 600; }
.accent { color: var(--accent); }
.warm { color: var(--warm); }

/* dimension list */
.dim-list { display: grid; gap: 8px; margin-top: 16px; }
.dim-row { display: grid; grid-template-columns: 92px 1fr 34px; align-items: center; gap: 10px; font-size: 13px; }
.dim-row .lab { color: var(--ink-mid); }
.dim-row .track { display: block; height: 7px; background: var(--surface-2); border-radius: 99px; overflow: hidden; }
.dim-row .fill { display: block; height: 100%; min-width: 3px; background: linear-gradient(90deg, var(--accent), oklch(0.8 0.13 220)); border-radius: 99px; }
.dim-row .val { text-align: right; font-family: var(--mono); color: var(--ink); }

/* quotes (signature prompts) */
.quote { font-size: 15px; line-height: 1.5; color: var(--ink); border-left: 2px solid var(--accent); padding-left: 14px; font-style: italic; }
.quote.warm-q { border-left-color: var(--warm); }
.meta { margin-top: 12px; font-family: var(--mono); font-size: 11px; color: var(--ink-low); letter-spacing: 0.04em; }

/* improve section */
.section-head { margin: 44px 0 6px; font-size: clamp(24px, 3.4vw, 34px); font-weight: 800; letter-spacing: -0.02em; }
.section-sub { color: var(--ink-mid); margin: 0 0 8px; max-width: 64ch; }
.insight { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); padding: 22px; }
.insight.pri-high { border-color: oklch(0.8 0.15 64 / 0.5); }
.insight .tagrow { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.tag { font-family: var(--mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; padding: 3px 8px; border-radius: 99px; border: 1px solid var(--border); color: var(--ink-mid); }
.tag.t-improve { color: var(--warm); border-color: var(--warm); }
.tag.t-strength { color: var(--good); border-color: oklch(0.78 0.15 155 / 0.5); }
.tag.t-fun { color: var(--accent); border-color: oklch(0.74 0.16 248 / 0.5); }
.insight h3 { margin: 0 0 6px; font-size: 18px; font-weight: 700; }
.insight .obs { color: var(--ink-mid); margin: 0 0 8px; font-size: 14px; }
.insight .rec { margin: 0 0 14px; font-size: 15px; }
.rewrite { display: grid; gap: 8px; margin-top: 12px; }
.rw { border: 1px solid var(--border-soft); border-radius: 12px; padding: 10px 12px; font-family: var(--mono); font-size: 12.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word; }
.rw.before { color: var(--ink-low); }
.rw.after { color: var(--ink); border-color: oklch(0.74 0.16 248 / 0.4); background: var(--accent-soft); }
.rw .lbl { display: block; font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--ink-low); margin-bottom: 4px; }
.rw .lbl.a { color: var(--accent); }
.why { font-size: 12.5px; color: var(--ink-mid); margin: 2px 2px 0; }
.tmpl { margin-top: 12px; position: relative; }
.copy-btn { position: absolute; top: 8px; right: 8px; font-family: var(--mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase;
  background: var(--surface-2); color: var(--ink-mid); border: 1px solid var(--border); border-radius: 8px; padding: 4px 8px; cursor: pointer; }
.copy-btn:hover { color: var(--ink); border-color: var(--accent); }

/* charts inherit class names from v1 charts.ts */
.chart { width: 100%; height: auto; display: block; }
.radar-ring { fill: none; stroke: var(--border-soft); stroke-width: 1; }
.radar-spoke { stroke: var(--border-soft); stroke-width: 1; }
.radar-area { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2; }
.radar-dot { fill: var(--accent); }
.radar-label { fill: var(--ink-mid); font-family: var(--sans); font-size: 13px; }
.bar { fill: var(--accent); }
.bar-peak { fill: var(--warm); }
.bar-track { fill: var(--surface-2); }
.bar-h { fill: var(--accent); }
.axis-tick { fill: var(--ink-low); font-family: var(--mono); font-size: 10px; }
.model-label { fill: var(--ink); font-family: var(--sans); font-size: 13px; }
.model-pct { fill: var(--ink-mid); font-family: var(--mono); font-size: 12px; }

/* projects */
.proj { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--border-soft); font-size: 14px; }
.proj:last-child { border-bottom: 0; }
.proj .n { color: var(--ink-mid); font-variant-numeric: tabular-nums; }

/* footer */
.foot { margin-top: 48px; padding-top: 22px; border-top: 1px solid var(--border-soft); color: var(--ink-low); font-size: 12.5px; }
.foot .guarantee { color: var(--good); font-weight: 600; }
.foot .row { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 8px; font-family: var(--mono); }

/* reveal animation (gated) */
.reveal { opacity: 0; transform: translateY(14px); }
.reveal.in { opacity: 1; transform: none; transition: opacity .6s ease, transform .6s cubic-bezier(.2,.7,.2,1); }
@media (prefers-reduced-motion: reduce) { .reveal { opacity: 1 !important; transform: none !important; transition: none !important; } }

@media (max-width: 860px) {
  .card, .card.span6, .card.span8 { grid-column: span 6; }
}
@media (max-width: 560px) {
  .card, .card.span6, .card.span8, .card.span12 { grid-column: span 12; }
  .hero h1 { font-size: clamp(34px, 12vw, 56px); }
}
`;
