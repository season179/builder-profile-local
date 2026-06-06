/** Secondary rules: strengths to reinforce and lighter / fun observations. */
import { DIMENSION_LABELS } from "../constants.js";
import type { Metrics } from "../metrics/types.js";
import { TRADEOFFS_TEMPLATE } from "./prompts.js";
import {
  LOW_THINK_PER_SESSION,
  PARALLEL_STRONG,
  POLITE_THANKS_MIN,
  REDIRECT_LOW,
  pct,
  rankDimensions,
} from "./rules-util.js";
import type { Insight } from "./types.js";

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
