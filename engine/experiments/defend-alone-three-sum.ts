// Groups the results of defend-alone-three.ts: defending alone minus passing, in net points a hand.
// Usage: node experiments/defend-alone-three-sum.ts file.jsonl...
import { readFileSync } from 'node:fs';

interface Row { level: string; shard: number; id: number; vs: string; tops: number; benny: boolean; trumpAce: boolean; aces: number; dealer: boolean; partnerDeals: boolean; pass: number; alone: number; passMakers: number; aloneMakers: number }
const rows: Row[] = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.endsWith('}')).map((l) => JSON.parse(l) as Row));
const seen = new Set<string>();
for (const r of rows) {
  const k = `${r.level}|${r.shard}|${r.id}|${r.dealer}|${r.partnerDeals}`;
  if (seen.has(k)) throw new Error(`counted twice: ${k}`);
  seen.add(k);
}
const topsOf = (r: Row) => r.tops === 0 ? 'no top' : r.tops === 1 ? (r.benny ? '1 top, Benny' : '1 top, Bower') : r.tops === 2 ? '2 tops' : '3 tops';
const GROUPS: [string, (r: Row) => string][] = [
  ['tops', (r) => String(Math.min(r.tops, 2))],
  ['tops, Aces', (r) => `${Math.min(r.tops, 2)} | ${Math.min(r.aces, 2)} aces`],
  ['kind, Aces', (r) => `${topsOf(r)} | ${Math.min(r.aces, 2)} aces`],
  ['1 top, trump Ace?, Aces', (r) => r.tops === 1 ? `1 top${r.trumpAce ? ' + trump A' : ''} | ${Math.min(r.aces, 2)} aces` : ''],
  ['1 top: seat', (r) => r.tops === 1 ? (r.dealer ? 'dealer' : r.partnerDeals ? 'partner deals' : 'other side deals') : ''],
];
for (const vs of ['two', 'loner']) for (const [name, key] of GROUPS) {
  console.log(`\n== vs ${vs}: ${name}`);
  const keys = [...new Set(rows.filter((r) => r.vs === vs).map(key))].filter(Boolean).sort();
  for (const k of keys) {
    const cell = (level: string) => {
      const m = rows.filter((r) => r.level === level && r.vs === vs && key(r) === k), n = m.length;
      if (n < 20) return `n ${n}`.padEnd(52);
      const mean = (f: (r: Row) => number) => m.reduce((a, r) => a + f(r), 0) / n;
      const d = mean((r) => r.alone - r.pass), se = Math.sqrt(mean((r) => (r.alone - r.pass - d) ** 2) / n);
      const pct = (f: (r: Row) => boolean) => `${(100 * mean((r) => Number(f(r)))).toFixed(0)}%`;
      return `n ${n} ${d >= 0 ? '+' : ''}${d.toFixed(2)} ±${(1.96 * se).toFixed(2)} euchre ${pct((r) => r.passMakers < 3)}->${pct((r) => r.aloneMakers < 3)}`.padEnd(52);
    };
    console.log(k.padEnd(28), 'REG', cell('medium'), 'LEAGUE', cell('hard'));
  }
}
