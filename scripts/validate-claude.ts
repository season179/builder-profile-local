/** Throwaway: validate Claude parser + aggregator + dimensions on real data. */
import { Aggregator } from "../src/metrics/aggregate.js";
import { iterClaudeSessions } from "../src/parse/claude.js";

const dir = process.argv[2];
if (!dir) {
  process.stderr.write("usage: tsx scripts/validate-claude.ts <claude-project-dir>\n");
  process.exit(1);
}
const agg = new Aggregator();
let n = 0;
for (const s of iterClaudeSessions(dir, 0)) {
  agg.add(s);
  n++;
}
const m = agg.finalize(Date.now(), 0);
process.stdout.write(`sessions parsed: ${n}\n`);
process.stdout.write(JSON.stringify(m, null, 2));
process.stdout.write("\n");
