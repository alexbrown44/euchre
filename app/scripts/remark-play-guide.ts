// Re-marks "the guide's rule of thumb" in the card-play puzzles with the coach's card, so the
// puzzles, the coach and the strategy guide agree (card-play review, 29 Nov 2026). A starter
// puzzle whose guide card is now clearly worse than the best is moved to the seasoned level,
// since starter puzzles are the ones where the guide's rule gives the right answer.
//
// Usage (from app/): node scripts/remark-play-guide.ts

import { readFileSync, writeFileSync } from 'node:fs';
import { cardId, parseCard } from '../../engine/src/cards.ts';
import { playHint } from '../src/learn/coach.ts';
import { gradePlay, toState, type PlayQuestion } from '../src/learn/play.ts';

const FILE = 'src/learn/data/play-bank.json';
const bank = JSON.parse(readFileSync(FILE, 'utf8')) as PlayQuestion[];
let changed = 0, demoted = 0;
for (const q of bank) {
  const card = cardId(playHint(toState(q), q.seat, [0, 0], 10, parseCard(q.upcard)).card!);
  if (card === q.guide) continue;
  console.log(`${q.id} (${q.level}, ${q.topic}): guide ${q.guide} → ${card}, now ${gradePlay(q, card)}`);
  q.guide = card;
  changed++;
  if (q.level === 'beginner' && gradePlay(q, card) === 'wrong') {
    q.level = 'seasoned';
    demoted++;
  }
}
writeFileSync(FILE, JSON.stringify(bank, null, 1) + '\n');
console.log(`${changed} puzzles re-marked; ${demoted} starter puzzles moved to seasoned.`);
