/**
 * Reusable prompt templates surfaced in coaching insights. Copy-pasteable,
 * second person, opinionated. Pure data — no logic, no I/O.
 */

/** Open with a plan before touching multi-file or schema work. */
export const PLANNING_TEMPLATE =
  "Before writing any code: list the files you'll touch, the approach in 3–5 bullets, " +
  "and the risks. Then stop and wait for my go before editing.";

/** Front-load enough context that the agent doesn't have to ask. */
export const SCOPING_TEMPLATE =
  "Goal: <one sentence>. Files in play: <paths>. Constraints: <stack/style/limits>. " +
  "Done = <one observable result>. Don't ask clarifying questions unless blocked.";

/** Batch a known sequence so you're not approving each step. */
export const DO_ALL_TEMPLATE =
  "Do all of the following end-to-end without stopping for confirmation between steps: " +
  "<step 1>, <step 2>, <step 3>. Only stop if you hit a real blocker, then surface it.";

/** Force a review pass before anything is considered shippable. */
export const REVIEW_BEFORE_MERGE_TEMPLATE =
  "Before you call this done: re-read the diff, run the tests, and list anything you " +
  "stubbed, skipped, or are unsure about. Don't claim 'done' until that list is empty.";

/** Make the model think before it commits to one path. */
export const TRADEOFFS_TEMPLATE =
  "Don't code yet. Give me 2–3 approaches with tradeoffs (effort, risk, reversibility), " +
  "name the files each touches, and recommend one. I'll pick, then you build.";

/** Pick the right model for the job instead of defaulting to one. */
export const MODEL_ROUTING_TEMPLATE =
  "Use a stronger model (e.g. Opus) for architecture and ambiguous design calls; " +
  "switch to a faster/cheaper one for mechanical edits, renames, and boilerplate.";
