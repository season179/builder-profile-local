/** Tunable thresholds and lexicons. No magic numbers inline. */

/** Tool names that mutate files — counted as "edits" (estimate, not git LOC). */
export const EDIT_TOOL_NAMES: ReadonlySet<string> = new Set([
  "Edit",
  "Write",
  "MultiEdit",
  "NotebookEdit",
  "apply_patch", // codex
]);

/** Codex function_call names that mutate the workspace. */
export const CODEX_WRITE_CALLS: ReadonlySet<string> = new Set([
  "apply_patch",
  "shell", // codex routes file writes through shell/apply_patch
]);

/** A prompt counts as "polite" if it matches this. */
export const POLITE_RE = /\b(thank|thanks|thx|please|appreciate|cheers|much obliged)\b/i;

/** A prompt is a "crash out" if it is mostly SHOUTING and long enough to mean it. */
export const CRASHOUT_MIN_LEN = 12;
export const CRASHOUT_MIN_CAPS_RATIO = 0.6;

/** Short prompts (≤ this many words) are candidates for the "go-to phrase" tally. */
export const GOTO_MAX_WORDS = 8;
/** Prune the phrase map back to this many entries when it grows past 2x. */
export const PHRASE_MAP_CAP = 4000;

/** "Straight to the point" if at least this fraction of prompts are under SHORT_WORDS. */
export const SHORT_WORDS = 10;

/** Lines/blocks that are injected context, not human prompts — filtered out. */
export const NON_PROMPT_MARKERS: readonly string[] = [
  "[Request interrupted",
  "<command-name>",
  "<command-message>",
  "<local-command-stdout>",
  "<local-command-stderr>",
  "<system-reminder>",
  "Caveat: The messages below",
  "<environment_context>",
  "# Instructions",
  "<user_instructions>",
];

export const INTERRUPT_MARKER = "[Request interrupted by user]";

/** Words ignored when finding the most-used short phrase. */
export const STOPWORDS: ReadonlySet<string> = new Set([
  "the", "a", "an", "to", "of", "and", "or", "is", "it", "this", "that",
  "for", "on", "in", "with", "you", "i", "me", "my", "we", "us", "do",
  "can", "should", "would", "could", "please", "now", "ok", "okay", "yes",
  "no", "if", "but", "so", "as", "at", "be", "by", "are", "was",
]);

/** Chronotype bands keyed by peak local hour (0–23). */
export interface Chronotype {
  readonly id: string;
  readonly label: string;
  /** inclusive start hour, exclusive end hour (wraps past midnight if start>end). */
  readonly start: number;
  readonly end: number;
}

export const CHRONOTYPES: readonly Chronotype[] = [
  { id: "early-bird", label: "Early bird", start: 5, end: 9 },
  { id: "morning", label: "Morning builder", start: 9, end: 12 },
  { id: "afternoon", label: "Afternoon builder", start: 12, end: 17 },
  { id: "evening", label: "Evening builder", start: 17, end: 22 },
  { id: "night-owl", label: "Night owl", start: 22, end: 5 },
];

export const WEEKDAYS: readonly string[] = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

/** Dimensions scored 0–100. Order is stable for the radar render. */
export const DIMENSIONS = [
  "steering",
  "execution",
  "engineering",
  "product",
  "planning",
] as const;
export type DimensionId = (typeof DIMENSIONS)[number];

export const DIMENSION_LABELS: Readonly<Record<DimensionId, string>> = {
  steering: "Steering",
  execution: "Execution",
  engineering: "Engineering",
  product: "Product instinct",
  planning: "Planning",
};

/** Archetype definition. Each user's strongest dimension selects one. */
export interface Archetype {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
}

/**
 * One archetype per dimension, keyed by the user's #1 (strongest) dimension.
 * Keying on the single top dimension always resolves — no coverage gaps.
 */
export const ARCHETYPE_BY_DIM: Readonly<Record<DimensionId, Archetype>> = {
  planning: {
    id: "architect",
    name: "The Architect",
    blurb: "You plan first, codify your decisions, and build scaffolding that compounds.",
  },
  engineering: {
    id: "craftsman",
    name: "The Craftsman",
    blurb: "You sweat the implementation — thinking deeply, editing precisely, holding the quality line.",
  },
  execution: {
    id: "velocity-machine",
    name: "The Velocity Machine",
    blurb: "You ship. Many tools, many agents, fast loops — output is the point.",
  },
  steering: {
    id: "navigator",
    name: "The Navigator",
    blurb: "You keep a tight hand on the wheel — redirecting agents the moment they drift.",
  },
  product: {
    id: "product-mind",
    name: "The Product Mind",
    blurb: "You think in users and outcomes, steering the build toward what actually matters.",
  },
};

/** Fallback only when there is no signal at all. */
export const DEFAULT_ARCHETYPE: Archetype = {
  id: "generalist",
  name: "The Generalist",
  blurb: "You move fluidly across planning, building, and steering without a single dominant mode.",
};
