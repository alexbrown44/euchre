// Puts the results of quiz-defend-recheck.ts into the quiz's bank: new averages and margins, the guide's
// new answer (Finding 23), and the level, by the same tests as quiz-after-call.ts. Questions that are now
// too close to call are left out.
// Usage: node experiments/quiz-defend-update.ts results.txt...
import { readFileSync, writeFileSync } from 'node:fs';
import { guideChoice, type BankQuestion } from '../../app/src/learn/bidding.ts';

const P = new URL('../../app/src/learn/data/after-call-bank.json', import.meta.url);
const bank = JSON.parse(readFileSync(P, 'utf8')) as BankQuestion[];
const res = new Map(process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('JSON ')).map((l) => JSON.parse(l.slice(5)) as { id: string; samples: number; means: number[]; margins: number[] })).map((r) => [r.id, r]));
const kept: BankQuestion[] = [];
let agreed = 0;
for (const q of bank) {
  if (q.situation !== 'defend' && q.situation !== 'defend-loner') { kept.push(q); continue; }
  const r = res.get(q.id);
  if (!r) throw new Error(`no result for ${q.id}`);
  const before = `${q.level}, best ${q.options[1]!.mean > q.options[0]!.mean ? 'alone' : 'keep'}`;
  const gap = Math.abs(r.means[1]! - r.means[0]!);
  if (gap <= Math.max(0.05, ...r.margins)) { console.log(`${q.id} (${before}): now too close, left out`); continue; }
  q.options.forEach((o, i) => { o.mean = r.means[i]!; o.margin = r.margins[i]!; });
  q.samples = r.samples;
  q.guide = guideChoice(q);
  const bestAlone = r.means[1]! > r.means[0]!, agrees = (q.guide.type === 'goAlone') === bestAlone;
  if (agrees) agreed++;
  q.level = agrees && gap >= 0.4 ? 'beginner' : 'seasoned';
  const after = `${q.level}, best ${bestAlone ? 'alone' : 'keep'}`;
  if (after !== before) console.log(`${q.id}: ${before} -> ${after}`);
  if (!agrees) console.log(`${q.id}: guide disagrees`, q.hand.join(' '), q.trump, q.situation, r.means);
  kept.push(q);
}
writeFileSync(P, JSON.stringify(kept, null, 1) + '\n');
const n = (s: string, l: string) => kept.filter((q) => q.situation === s && q.level === l).length;
console.log(`${bank.length} -> ${kept.length} questions; the guide agrees with ${agreed} of the defending ones. Starter/seasoned: two makers ${n('defend', 'beginner')}/${n('defend', 'seasoned')}, loner ${n('defend-loner', 'beginner')}/${n('defend-loner', 'seasoned')}`);
