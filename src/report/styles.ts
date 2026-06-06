/** Inline stylesheet for the report. Dark theme, system fonts, responsive grid.
 *  No external fonts or assets — everything ships in the one HTML string. */

export const REPORT_CSS = `
:root {
  --bg: #0d1117;
  --panel: #161b22;
  --panel-2: #1c2230;
  --border: #2a3140;
  --text: #e6edf3;
  --muted: #8b949e;
  --accent: #58a6ff;
  --accent-2: #7ee787;
  --peak: #f0883e;
  --track: #21262d;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", ui-sans-serif,
    system-ui, Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.wrap { max-width: 1040px; margin: 0 auto; padding: 32px 20px 64px; }
.header {
  background: linear-gradient(135deg, var(--panel-2), var(--panel));
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 28px 28px 24px;
  margin-bottom: 24px;
}
.eyebrow { color: var(--accent); font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 8px; }
.archetype { font-size: 34px; font-weight: 700; margin: 0 0 12px; letter-spacing: -0.02em; }
.summary { color: var(--text); font-size: 17px; max-width: 60ch; margin: 0; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}
.card {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 18px 20px;
  min-width: 0;
}
.card.wide { grid-column: 1 / -1; }
.card.span-2 { grid-column: span 2; }
.card h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin: 0 0 14px; font-weight: 600; }
.stat { font-size: 30px; font-weight: 700; letter-spacing: -0.02em; }
.stat-sub { color: var(--muted); font-size: 14px; margin-top: 4px; }
.kvs { display: grid; gap: 8px; margin: 0; }
.kv { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; }
.kv dt { color: var(--muted); }
.kv dd { margin: 0; font-variant-numeric: tabular-nums; }
.muted { color: var(--muted); }
.quote { font-style: italic; font-size: 16px; border-left: 3px solid var(--accent); padding-left: 12px; margin: 0; word-break: break-word; }
ul.bullets { margin: 0; padding-left: 18px; }
ul.bullets li { margin-bottom: 8px; }
ul.bullets li:last-child { margin-bottom: 0; }
.tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
.tag { background: var(--panel-2); border: 1px solid var(--border); border-radius: 999px; padding: 4px 12px; font-size: 13px; }
.chart { width: 100%; height: auto; color: var(--accent); display: block; }
.radar-ring { fill: none; stroke: var(--border); stroke-width: 1; }
.radar-spoke { stroke: var(--border); stroke-width: 1; }
.radar-area { fill: rgba(88, 166, 255, 0.22); stroke: var(--accent); stroke-width: 2; stroke-linejoin: round; }
.radar-dot { fill: var(--accent); }
.radar-label { fill: var(--muted); font-size: 11px; }
.bar { fill: var(--accent); }
.bar-peak { fill: var(--peak); }
.bar-track { fill: var(--track); }
.bar-h { fill: var(--accent); }
.axis-tick { fill: var(--muted); font-size: 10px; }
.model-label { fill: var(--text); font-size: 13px; }
.model-pct { fill: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.footer {
  margin-top: 28px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  padding: 18px 20px;
  color: var(--muted);
  font-size: 13px;
}
.footer strong { color: var(--accent-2); }
.footer .privacy { color: var(--text); font-size: 14px; margin: 0 0 10px; }
@media (max-width: 640px) {
  .archetype { font-size: 26px; }
  .card.span-2 { grid-column: 1 / -1; }
}
@media print {
  body { background: #fff; color: #111; }
  .card, .header, .footer { border-color: #ccc; }
}
`.trim();
