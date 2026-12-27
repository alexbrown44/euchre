// Groups the lines of round2-two-trumps.ts. Usage: node experiments/round2-two-trumps-sum.ts file...
import { readFileSync } from 'node:fs';
const g = new Map<string, [number, number, number, number, number]>();
const add = (k: string, p: number, n: number) => { const s = g.get(k) ?? [0, 0, 0, 0, 0]; const d = n - p; s[0]++; s[1] += p; s[2] += n; s[3] += d; s[4] += d * d; g.set(k, s); };
for (const f of process.argv.slice(2)) for (const l of readFileSync(f, 'utf8').split('\n')) {
  if (!l) continue;
  const [role, rel, , tops, benny, right, left, ace, aces, suits, pass, name] = l.split(',');
  const p = Number(pass), n = Number(name), who = `${role} ${rel}`;
  const top = tops === '2' ? '2 tops' : benny === '1' ? 'Benny' : right === '1' ? 'Right' : left === '1' ? 'Left' : ace === '1' ? 'trump Ace, no top' : 'low trumps';
  const a = aces === '0' ? '0 Aces' : aces === '1' ? '1 Ace' : '2+ Aces';
  add(`1 ${who}`, p, n);
  add(`2 ${who} | ${tops === '0' ? 'no top' : tops === '1' ? '1 top' : '2 tops'} | ${a}`, p, n);
  add(`3 ${who} | ${top} | ${a}`, p, n);
  add(`4 ${who} | ${tops === '0' ? 'no top' : '1+ top'} | ${a} | ${suits} outside suits`, p, n);
}
for (const [k, [n, p, m, d, q]] of [...g].sort((a, b) => a[0].localeCompare(b[0]))) {
  if (n < 30) continue;
  const x = d / n, se = Math.sqrt(Math.max(0, q / n - x * x) / n);
  console.log(`${k.padEnd(62)} n=${String(n).padStart(6)} pass ${(p / n).toFixed(2).padStart(5)} name ${(m / n).toFixed(2).padStart(5)}  gain ${x >= 0 ? '+' : ''}${x.toFixed(2)} (±${(1.96 * se).toFixed(2)})${Math.abs(x) > 1.96 * se ? ' *' : ''}`);
}
