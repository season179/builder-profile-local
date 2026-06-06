/** HTML-escape user-derived text before embedding in the report. */

/**
 * Escape the five HTML-significant characters. `&` MUST run first, or the
 * later replacements get double-escaped (`<` → `&lt;` → `&amp;lt;`).
 * Every user-derived string (prompts, project names, phrases) passes through
 * this before reaching the document — the report is XSS-safe by construction.
 */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
