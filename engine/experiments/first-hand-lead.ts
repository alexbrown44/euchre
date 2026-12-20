// "Your first hand" (app/src/learn/firstHand.ts): you hold J♦ A♥ 9♥ A♠ 10♣, everyone passed the
// 10♦, you named hearts and lead first. The coach says to lead the J♦ (the Left Bower). Alex asked
// (20 Dec 2026): with the Benny and the Right Bower unseen, is fishing (the 9♥) or the A♠ better?
//
// Deals the other 20 unseen cards at random (the 10♦ stays the upcard), keeping only deals where
// the bots would have bid as in the script: all pass in round one, then all pass after hearts is
// named (no loners, no lone defenders). Each deal is played out from every opening lead, several
// times with the same seeds for each lead, by the chosen bots. Result: average points for your team
// (raw; at 0-0 every point counts).
//
// Usage: node experiments/first-hand-lead.ts [deals=2000] [level=medium|hard] [repeats=1]

import { parseCard, sameCard, type Card } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import type { Deal } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const DEALS = Number(process.argv[2] ?? 2000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const REPEATS = Number(process.argv[4] ?? 1);
const TARGET = 10;
const score: Score = [0, 0];

const mine = 'JD AH 9H AS 10C'.split(' ').map(parseCard);
const upcard = parseCard('10D');
const unseen = newDeck().filter((c) => !mine.some((m) => sameCard(m, c)) && !sameCard(c, upcard));
const LEADS = ['JD', '9H', 'AH', 'AS', '10C'];

const sums = new Map<string, { n: number; pts: number; sq: number; euchred: number; march: number }>();
const rng = createRng(20_261_220 + (LEVEL === 'hard' ? 1 : 0));
let kept = 0;
let tried = 0;
while (kept < DEALS) {
  tried++;
  const rest = shuffle(unseen, rng);
  const deal: Deal = {
    dealer: 3,
    hands: [mine, rest.slice(0, 5), rest.slice(5, 10), rest.slice(10, 15)],
    kitty: [upcard, ...rest.slice(15, 19)],
    upcard,
  };
  // Would the others have bid as in the script? Always judged by the Regular bot (fast, and the
  // same filter whichever bots play the hand out).
  const judge = makeBot('medium', 1);
  let b = startBidding(deal);
  let ok = true;
  while (b.turn !== null) {
    if (b.turn === 0) {
      b = applyBidAction(b, b.phase === 'round2' ? { type: 'name', suit: 'H', alone: false } : { type: 'pass' });
      continue;
    }
    const a = judge.bid(bidView(b, b.turn, score, TARGET));
    if (a.type !== 'pass') { ok = false; break; }
    b = applyBidAction(b, a);
  }
  if (!ok || b.phase !== 'done') continue;
  const contract = contractOf(b);
  if (contract.maker !== 0 || contract.trump !== 'H' || contract.makerLoner !== null || contract.loneDefender !== null) continue;
  kept++;
  if (kept % 200 === 0) process.stderr.write(`${kept}/${DEALS} deals (${tried} tried)\n`);
  const start = startPlay(contract, deal.dealer);
  for (const lead of LEADS) {
    for (let r = 0; r < REPEATS; r++) {
      const seed = 7_000_000 + kept * 100 + r * 10;
      const bots = [0, 1, 2, 3].map((i) => makeBot(LEVEL, seed + i));
      let s = applyPlay(start, parseCard(lead));
      while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(playView(s, s.turn, score, TARGET, upcard, b.history)));
      const t = makerTricks(s);
      const res = scoreHand(s.contract, t);
      const pts = res.team === 0 ? res.points : -res.points;
      const g = sums.get(lead) ?? { n: 0, pts: 0, sq: 0, euchred: 0, march: 0 };
      g.n++; g.pts += pts; g.sq += pts * pts; if (t < 3) g.euchred++; if (t === 5) g.march++;
      sums.set(lead, g);
    }
  }
}

const base = sums.get('JD')!;
for (const lead of LEADS) {
  const g = sums.get(lead)!;
  const mean = g.pts / g.n;
  const sd = Math.sqrt(g.sq / g.n - mean * mean);
  console.log(
    `${lead.padEnd(4)} ${mean.toFixed(3)} pts (±${(1.96 * sd / Math.sqrt(g.n)).toFixed(3)})  vs J♦ ${(mean - base.pts / base.n >= 0 ? '+' : '')}${(mean - base.pts / base.n).toFixed(3)}  euchred ${(100 * g.euchred / g.n).toFixed(1)}%  march ${(100 * g.march / g.n).toFixed(1)}%`,
  );
}
console.log(`${LEVEL} bots, ${kept} deals kept of ${tried} (${(100 * kept / tried).toFixed(0)}%), ${REPEATS} play-out(s) per lead`);
