import { STOPWORDS } from "../constants.js";

/** Low-signal prompts excluded from the "go-to phrase" tally. */
const NOISE: ReadonlySet<string> = new Set([
  "continue", "go", "go on", "ok", "okay", "yes", "y", "yep", "yeah", "no",
  "next", "do it", "proceed", "stop", "wait", "sure", "thanks", "thank you",
  "k", "yes please", "continue please", "carry on",
]);

/** Common typos used to flag "cryptic" prompts. */
const COMMON_TYPOS: ReadonlySet<string> = new Set([
  "teh", "wrok", "taht", "recieve", "adn", "thsi", "fro", "nad", "ot", "fix",
  "dont", "doesnt", "wont", "cant", "isnt", "didnt", "wasnt", "couldnt",
  "thier", "alot", "definately", "seperate", "occured", "untill", "whetever",
  "wtih", "hte", "jsut", "liek", "becuase", "wht", "wat", "u", "ur", "plz",
]);

/** Normalize a short prompt for frequency counting. */
export function normPhrase(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_>#]/g, "")
    .replace(/[.!?,;:"']+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** True if this normalized phrase should be counted as a go-to candidate. */
export function isPhraseCandidate(norm: string, words: number, maxWords: number): boolean {
  if (words < 1 || words > maxWords) return false;
  if (norm.length < 3) return false;
  if (!/[a-z]/.test(norm)) return false; // pure digits/punctuation ("1", "ok.") are noise
  if (NOISE.has(norm)) return false;
  if (words === 1 && STOPWORDS.has(norm)) return false;
  return true;
}

/**
 * True if the text reads like pasted code / JSON / a log line rather than a
 * human sentence — keeps error payloads out of the "crash-out" and "cryptic" picks.
 */
export function looksLikePastedCode(text: string): boolean {
  if (/[{}`]|":|:\/\/|<\/?[a-z]|=>|\$\(|\bfunction\b/i.test(text)) return true;
  if (/(^|\s)[/~][\w.-]+\/[\w.-]/.test(text)) return true; // filesystem path
  if (/\.(pdf|png|jpe?g|gif|svg|mp4|mov|tsx?|jsx?|json|md|csv|html?|css|py|sh|zip)\b/i.test(text))
    return true; // file reference
  if ((text.match(/\//g)?.length ?? 0) >= 3) return true; // path-ish slash density
  let symbols = 0;
  for (const ch of text) if (!/[a-z0-9\s.,!?'"-]/i.test(ch)) symbols++;
  return symbols / text.length > 0.12;
}

/** Count suspicious (typo-looking) tokens — higher = more cryptic. */
export function typoScore(text: string): number {
  const tokens = text.toLowerCase().match(/[a-z]+/g) ?? [];
  let score = 0;
  for (const tok of tokens) {
    if (COMMON_TYPOS.has(tok)) score += 2;
    else if (tok.length >= 4 && !/[aeiou]/.test(tok)) score += 1;
    else if (/(.)\1\1/.test(tok)) score += 1; // 3+ repeated chars
  }
  return score;
}
