/**
 * Primary coaching rules: one pure function per rule, `(m) => Insight | null`.
 * null = the rule doesn't apply. Every Insight that fires cites a real number
 * from `m`. Secondary (strength/fun) rules live in ./rules-strengths.
 */

import { DIMENSION_LABELS, DIMENSIONS } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import { DO_ALL_TEMPLATE, MODEL_ROUTING_TEMPLATE, PLANNING_TEMPLATE, SCOPING_TEMPLATE, TRADEOFFS_TEMPLATE } from "./prompts.js";
import {
  dimensionStrengthRule,
  parallelStrongRule,
  politenessRule,
  redirectLowRule,
  thinkingRule,
} from "./rules-strengths.js";
import {
  GOTO_LOW_SIGNAL_RE,
  MODEL_DOMINANT,
  PARALLEL_WEAK,
  PLAN_GAP_MAX,
  PROMPT_MEDIAN_HIGH,
  REDIRECT_HIGH,
  SHORT_SHARE_HIGH,
  pct,
  rankDimensions,
  type Rule,
} from "./rules-util.js";
import type { Insight } from "./types.js";

/** Plan mode almost never opened — the headline gap for most users. */
export function planModeRule(m: Metrics): Insight | null {
  const { openedRate, denom } = m.planMode;
  if (denom <= 0 || openedRate >= PLAN_GAP_MAX) return null;
  return {
    id: "plan-mode-gap",
    title: "Plan before multi-file work",
    observation: `You opened plan mode in just ${pct(openedRate)} of your ${denom} Claude sessions.`,
    recommendation:
      "For anything touching multiple files or a schema, open plan mode (or ask for a plan) " +
      "first. A 30-second plan catches the wrong-file edit before it happens.",
    priority: "high",
    tone: "improve",
    promptTemplate: PLANNING_TEMPLATE,
    rewrite: {
      before: "build the export feature",
      after:
        "Plan first: list the files you'll touch and the approach for the export feature, " +
        "then wait for my go before editing.",
      why: "The agent commits to a path you can correct before any code is written.",
    },
  };
}

/** Long median prompts but a big tail of terse one-liners. */
export function promptLengthRule(m: Metrics): Insight | null {
  const { median, underShortShare } = m.promptLength;
  if (median <= PROMPT_MEDIAN_HIGH || underShortShare <= SHORT_SHARE_HIGH) return null;
  return {
    id: "prompt-length-split",
    title: "Front-load your short prompts",
    observation: `Your median prompt is ${median} words, yet ${pct(underShortShare)} are terse one-liners.`,
    recommendation:
      "Your detailed prompts work — apply the same context to the short ones. A one-line " +
      "ask makes the agent guess; name the file, the goal, and what 'done' looks like.",
    priority: "medium",
    tone: "improve",
    promptTemplate: SCOPING_TEMPLATE,
    rewrite: {
      before: "fix the login bug",
      after:
        "In src/features/auth/login.ts the form submits twice on Enter — fix the double-submit. " +
        "Done = one POST per click, with a test.",
      why: "Names the file, the symptom, and the done criterion so the agent doesn't fish.",
    },
  };
}

/** Frequent redirects → write fuller initial prompts. */
export function redirectHighRule(m: Metrics): Insight | null {
  const { redirectShare, interrupts } = m.steering;
  if (redirectShare <= REDIRECT_HIGH) return null;
  return {
    id: "steering-redirects",
    title: "Cut mid-task redirects",
    observation: `You interrupt to redirect in ${pct(redirectShare)} of sessions (${interrupts} interrupts).`,
    recommendation:
      "Most redirects come from a thin first prompt. Spend the redirect's worth of typing " +
      "up front instead — scope, constraints, and the done criterion in the opening message.",
    priority: "medium",
    tone: "improve",
    promptTemplate: SCOPING_TEMPLATE,
    rewrite: {
      before: "add a settings page",
      after:
        "Add a settings page at /settings with a single 'Theme' toggle (light/dark), wired to " +
        "the existing theme store. No new deps. Done = toggle persists across reloads.",
      why: "Bounds the work so there's nothing left to redirect mid-build.",
    },
  };
}

/** Go-to phrase is a low-signal continuation → batch approvals instead. */
export function goToPhraseRule(m: Metrics): Insight | null {
  const g = m.goToPhrase;
  if (!g) return null;
  if (GOTO_LOW_SIGNAL_RE.test(g.phrase)) {
    return {
      id: "go-to-phrase",
      title: "Stop nudging it forward",
      observation: `Your go-to phrase "${g.phrase}" fired ${g.count} times across ${g.sessions} sessions.`,
      recommendation:
        "Those nudges mean the agent stopped to ask when it didn't need to. Authorize the " +
        "whole sequence up front so you're not babysitting each step.",
      priority: "medium",
      tone: "improve",
      promptTemplate: DO_ALL_TEMPLATE,
      rewrite: {
        before: "continue",
        after:
          "Do all of: write the function, add its test, run the suite. Don't stop for " +
          "confirmation between steps — only stop on a real blocker.",
        why: "One authorization replaces a dozen 'continue's.",
      },
    };
  }
  return {
    id: "go-to-phrase",
    title: "You have a signature ask",
    observation: `Your go-to phrase "${g.phrase}" shows up ${g.count} times across ${g.sessions} sessions.`,
    recommendation: "A clear, repeatable instruction — exactly the kind of prompt that ages well.",
    priority: "low",
    tone: "fun",
  };
}

/** Weakest dimension is planning or steering → a concrete habit to build. */
export function dimensionWeaknessRule(m: Metrics): Insight | null {
  const weakest = rankDimensions(m.dimensions)[DIMENSIONS.length - 1];
  if (!weakest || (weakest.id !== "planning" && weakest.id !== "steering")) return null;
  const isPlanning = weakest.id === "planning";
  return {
    id: "dimension-weakness",
    title: `Build your ${DIMENSION_LABELS[weakest.id].toLowerCase()} muscle`,
    observation: `${DIMENSION_LABELS[weakest.id]} is your lowest dimension at ${weakest.score}/100.`,
    recommendation: isPlanning
      ? "Start one habit: ask for a 3-bullet plan before any task that touches 2+ files."
      : "Read the agent's first move before it runs — catch drift in the plan, not the diff.",
    priority: "medium",
    tone: "improve",
    promptTemplate: isPlanning ? PLANNING_TEMPLATE : undefined,
  };
}

/** One model dominates → route harder tasks to a stronger model. */
export function modelChoiceRule(m: Metrics): Insight | null {
  const top = m.models[0];
  if (!top || top.share <= MODEL_DOMINANT) return null;
  return {
    id: "model-choice",
    title: "Route by task difficulty",
    observation: `${top.label} runs ${pct(top.share)} of your sessions (${top.sessions}).`,
    recommendation:
      "One model for everything leaves value on the table. Escalate to a stronger model " +
      "(e.g. Opus) for architecture and ambiguous work; drop to a faster one for mechanical edits.",
    priority: "medium",
    tone: "improve",
    promptTemplate: MODEL_ROUTING_TEMPLATE,
  };
}

/** Never parallelizes → suggest fanning out independent work. */
export function parallelWeakRule(m: Metrics): Insight | null {
  const { max } = m.parallel;
  if (max > PARALLEL_WEAK) return null;
  return {
    id: "parallel-weak",
    title: "Fan out independent work",
    observation: `Your peak was ${max} agent at a time — you run everything serially.`,
    recommendation:
      "When two tasks don't share state (e.g. two unrelated bug fixes), run them in parallel " +
      "agents. Independent work has no reason to wait in line.",
    priority: "medium",
    tone: "improve",
    promptTemplate: TRADEOFFS_TEMPLATE,
  };
}

/** Registration order = within-priority tiebreak. plan-mode first → natural headline. */
export const RULES: readonly Rule[] = [
  planModeRule,
  promptLengthRule,
  redirectHighRule,
  goToPhraseRule,
  modelChoiceRule,
  dimensionWeaknessRule,
  parallelWeakRule,
  thinkingRule,
  redirectLowRule,
  dimensionStrengthRule,
  parallelStrongRule,
  politenessRule,
];
