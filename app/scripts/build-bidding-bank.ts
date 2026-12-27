// Picks the "Would you call?" questions from the simulator's spots and writes:
//   app/src/learn/data/bidding-bank.json  (what the app uses)
//   BIDDING_QUIZ_REVIEW.md                (the same questions, for a person to check)
//
// Its averages have since been measured again (engine/experiments/quiz-recheck.ts and quiz-update.ts), so
// running this on the old spots would put the old numbers back.
//
// Usage (from app/):
//   node scripts/build-bidding-bank.ts ../engine/results/quiz-bank-all.json

import { readFileSync, writeFileSync } from 'node:fs';
import { actionKey, bestOption, CLOSE, grade, guideChoice, type BankQuestion, type Level } from '../src/learn/bidding.ts';
import { BEGINNER_GAP, writeReview } from './bidding-review.ts';

type Spot = Omit<BankQuestion, 'level'>;

const src = process.argv[2] ?? '../engine/results/quiz-bank-all.json';
const spots = JSON.parse(readFileSync(src, 'utf8')) as Spot[];

/** At most this share of each level's answers may be "pass". */
const MAX_PASS = 0.4;

const chosen: BankQuestion[] = [];
let dropped = 0;
for (const s of spots) {
  const q: BankQuestion = { ...s, level: 'seasoned' };
  // The guide's view is what the written guide says (not the Medium bot the simulator recorded).
  q.guide = guideChoice(q);
  if (!q.options.some((o) => actionKey(o.action) === actionKey(q.guide))) throw new Error(`${q.id}: the guide's choice isn't a legal option`);
  const best = bestOption(q);
  const fine = q.options.filter((o) => grade(q, actionKey(o.action)) !== 'wrong');
  // Every choice within the measuring error of the best: nothing to learn from it.
  if (fine.length === q.options.length) { dropped++; continue; }
  // The best must be clearly ahead of the nearest wrong choice.
  const wrong = q.options.filter((o) => grade(q, actionKey(o.action)) === 'wrong');
  const gap = best.mean - Math.max(...wrong.map((o) => o.mean));
  if (gap < CLOSE) { dropped++; continue; }
  const secondGap = best.mean - Math.max(...q.options.filter((o) => o !== best).map((o) => o.mean));
  const guideRight = grade(q, actionKey(q.guide)) !== 'wrong';
  q.level = fine.length === 1 && secondGap >= BEGINNER_GAP && guideRight ? 'beginner' : 'seasoned';
  chosen.push(q);
}

/**
 * The dealer's round-two spots, simulated on their own (3 Dec 2026: random deals almost never reach
 * them, as they need seven passes). Ids b200 and up. Capped per level so they don't crowd out the
 * other seats; the rest of the bank is chosen exactly as before.
 */
const isDealer2Run = (q: BankQuestion) => Number(q.id.slice(1, q.id.indexOf('-'))) >= 200;
const DEALER2_PER_LEVEL: Record<Level, number> = { beginner: 10, seasoned: 20 };

// Keep "pass" from dominating: most random hands are passes.
const bank: BankQuestion[] = [];
for (const level of ['beginner', 'seasoned'] as Level[]) {
  for (const dealer2 of [false, true]) {
    const qs = chosen.filter((q) => q.level === level && isDealer2Run(q) === dealer2);
    const calls = qs.filter((q) => bestOption(q).action.type !== 'pass');
    const passes = qs.filter((q) => bestOption(q).action.type === 'pass');
    if (!dealer2) {
      const maxPasses = Math.floor((calls.length * MAX_PASS) / (1 - MAX_PASS));
      bank.push(...calls, ...passes.slice(0, maxPasses));
    } else {
      const cap = DEALER2_PER_LEVEL[level];
      const nPasses = Math.min(passes.length, Math.floor(cap * MAX_PASS));
      const nCalls = Math.min(calls.length, cap - nPasses);
      bank.push(...calls.slice(0, nCalls), ...passes.slice(0, cap - nCalls));
    }
  }
}
// Hands where an experienced league player backed the guide's choice over the simulator's
// (Alex's review of the quiz, 2 Dec 2026): the guide's choice counts as right too. Marked after
// choosing the questions, so the choice of questions doesn't change.
const LEAGUE_BACKED = new Set(['b100-12', 'b103-5', 'b103-6', 'b104-13', 'b107-3', 'b107-9', 'b108-5', 'b2-0']);
for (const q of bank) if (LEAGUE_BACKED.has(q.id) && grade(q, actionKey(q.guide)) === 'wrong') q.leagueBacked = true;
if (bank.filter((q) => q.leagueBacked).length !== LEAGUE_BACKED.size) throw new Error('a league-backed question is missing, or already agrees with the guide');
// Where that makes every choice right, there's nothing left to learn: leave the question out.
for (let i = bank.length - 1; i >= 0; i--) {
  const q = bank[i]!;
  if (q.leagueBacked && q.options.every((o) => grade(q, actionKey(o.action)) !== 'wrong')) {
    console.log(`${q.id}: every choice is now right, left out`);
    bank.splice(i, 1);
  }
}
bank.sort((a, b) => (a.level === b.level ? a.id.localeCompare(b.id) : a.level === 'beginner' ? -1 : 1));
writeFileSync('src/learn/data/bidding-bank.json', JSON.stringify(bank));

writeReview(bank, `${spots.length} spots were simulated; ${dropped} were dropped because the choices were too close to call, and some plain passes were left out so passing doesn't dominate.`);
const count = (level: Level) => bank.filter((q) => q.level === level).length;
console.log(`bank: ${bank.length} questions (${count('beginner')} starter, ${count('seasoned')} seasoned); ${dropped} dropped as too close`);
