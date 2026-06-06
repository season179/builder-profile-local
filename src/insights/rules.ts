/**
 * Coaching rules: one pure function per rule, `(m) => Insight | null`.
 * null = the rule doesn't apply to this user. Every Insight that fires cites
 * a real number pulled from `m`. No I/O, no Date, no console.
 */

import { DIMENSION_LABELS, DIMENSIONS, type DimensionId } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import {
  DO_ALL_TEMPLATE,
  MODEL_ROUTING_TEMPLATE,
  PLANNING_TEMPLATE,
  SCOPING_TEMPLATE,
  TRADEOFFS_TEMPLATE,
} from "./prompts.js";
import type { Insight } from "./types.js";

/** A rule is a pure verdict over the metrics. */
export type Rule = (m: Metrics) => Insight | null;

const PLAN_GAP_MAX = 0.1;
const PROMPT_MEDIAN_HIGH = 20;
const SHORT_SHARE_HIGH = 0.2;
const REDIRECT_HIGH = 0.15;
const REDIRECT_LOW = 0.05;
const MODEL_DOMINANT = 0.6;
const PARALLEL_STRONG = 4;
const PARALLEL_WEAK = 1;
const LOW_THINK_PER_SESSION = 0.5;
const POLITE_THANKS_MIN = 3;
const GOTO_LOW_SIGNAL_RE = /\b(continue|carry on|keep going|go|ok|okay|yes|yep|next|do it)\b/i;

/** Round a 0–1 fraction to a whole-percent string, e.g. 0.04 → "4%". */
export const pct = (frac: number): string => `${Math.round(frac * 100)}%`;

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

/** Rarely redirects — a real strength worth reinforcing. */
export function redirectLowRule(m: Metrics): Insight | null {
  const { redirectShare } = m.steering;
  if (redirectShare >= REDIRECT_LOW) return null;
  return {
    id: "steering-clean",
    title: "Your prompts land first time",
    observation: `You redirect in only ${pct(redirectShare)} of sessions — agents rarely drift on you.`,
    recommendation:
      "Whatever you're doing in the opening prompt is working. Keep front-loading context; " +
      "it's why you don't burn turns steering.",
    priority: "low",
    tone: "strength",
  };
}

/** Go-to phrase is a low-signal continuation → batch approvals instead. */
export function goToPhraseRule(m: Metrics): Insight | null {
  const g = m.goToPhrase;
  if (!g) return null;
  const lowSignal = GOTO_LOW_SIGNAL_RE.test(g.phrase);
  if (lowSignal) {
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

/** Strongest dimension is engineering or execution → reinforce it. */
export function dimensionStrengthRule(m: Metrics): Insight | null {
  const top = rankDimensions(m.dimensions)[0];
  if (!top || (top.id !== "engineering" && top.id !== "execution")) return null;
  return {
    id: "dimension-strength",
    title: `${DIMENSION_LABELS[top.id]} is your edge`,
    observation: `${DIMENSION_LABELS[top.id]} leads your profile at ${top.score}/100.`,
    recommendation:
      top.id === "engineering"
        ? "You sweat the implementation. Lean on it — let the agent draft, you hold the quality line."
        : "You ship fast and broad. Keep the loop tight; just plan the risky slices before you sprint.",
    priority: "low",
    tone: "strength",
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

/** Many parallel agents → a genuine power-user strength. */
export function parallelStrongRule(m: Metrics): Insight | null {
  const { max, projects } = m.parallel;
  if (max < PARALLEL_STRONG) return null;
  return {
    id: "parallel-strong",
    title: "You fan out like a pro",
    observation: `You ran ${max} agents in parallel across ${projects.length} projects.`,
    recommendation:
      "Running independent work concurrently is the real throughput unlock. Keep splitting " +
      "tasks that don't share state.",
    priority: "low",
    tone: "strength",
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

/** Little extended thinking → suggest it for hard problems. */
export function thinkingRule(m: Metrics): Insight | null {
  const { thinkingBlocks, claudeSessions } = m.totals;
  if (claudeSessions <= 0) return null;
  const perSession = thinkingBlocks / claudeSessions;
  if (perSession >= LOW_THINK_PER_SESSION) return null;
  return {
    id: "thinking-low",
    title: "Think before hard problems",
    observation: `Only ${thinkingBlocks} thinking blocks across ${claudeSessions} sessions.`,
    recommendation:
      "For gnarly bugs and design calls, ask for extended thinking. Letting it reason first " +
      "beats three rounds of patch-and-pray.",
    priority: "low",
    tone: "improve",
    promptTemplate: TRADEOFFS_TEMPLATE,
  };
}

/** Light personality note on politeness. */
export function politenessRule(m: Metrics): Insight | null {
  const { thanks } = m.politeness;
  if (thanks < POLITE_THANKS_MIN) return null;
  return {
    id: "politeness",
    title: "You say thanks",
    observation: `You thanked your agent ${thanks} times. Manners cost nothing.`,
    recommendation: "No notes — just a nice signal that you treat the tools like teammates.",
    priority: "low",
    tone: "fun",
  };
}

/** dims sorted strongest → weakest; ties broken by stable DIMENSIONS order. */
function rankDimensions(
  dims: Readonly<Record<DimensionId, number>>,
): readonly { readonly id: DimensionId; readonly score: number }[] {
  return DIMENSIONS.map((id) => ({ id, score: dims[id] })).sort((a, b) => b.score - a.score);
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
