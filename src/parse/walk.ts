import fs from "node:fs";
import path from "node:path";

/** Recursively list `.jsonl` files under `dir`. Returns [] if dir is absent. */
export function findJsonl(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { recursive: true, encoding: "utf8" });
  return entries
    .filter((e) => e.endsWith(".jsonl"))
    .map((e) => path.join(dir, e));
}

/** Read a file's lines lazily-ish: split on newline, drop empties. */
export function readLines(file: string): string[] {
  const raw = fs.readFileSync(file, "utf8");
  return raw.split("\n").filter((l) => l.length > 0);
}
