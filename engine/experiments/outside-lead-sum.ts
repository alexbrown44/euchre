// Adds up the shards of experiments/outside-lead.ts. Usage: node experiments/outside-lead-sum.ts file...
import { readFileSync } from 'node:fs';
const counts: Record<string, number> = {}, groups: Record<string, number[]> = {};
let hands = 0;
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  hands += j.hands;
  for (const [k, n] of Object.entries(j.counts as Record<string, number>)) counts[k] = (counts[k] ?? 0) + n;
  for (const [k, g] of Object.entries(j.groups as Record<string, number[]>)) groups[k] = (groups[k] ?? [0, 0, 0]).map((x, i) => x + g[i]!);
}
console.log(`${hands} hands`, counts);
for (const [k, [n, sum, sq]] of Object.entries(groups).sort()) {
  const m = sum! / n!, se = Math.sqrt(Math.max(0, sq! / n! - m * m) / n!);
  console.log(`${k.padEnd(62)} n=${String(n).padStart(7)}  ${m >= 0 ? '+' : ''}${m.toFixed(3)} (±${(1.96 * se).toFixed(3)})`);
}
