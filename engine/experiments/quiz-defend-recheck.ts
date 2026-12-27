// Re-runs defending-alone quiz questions with today's League bots (27 Dec 2026): do their answers still
// hold? The bank was made with an earlier Monte Carlo bot that didn't use the calls to work out who
// holds what. Hidden cards are redealt, keeping redeals where league-style callers make the same calls.
//
// Usage: node experiments/quiz-defend-recheck.ts <league|old> [samples=200] id,id,...
import { readFileSync } from 'node:fs';
import { cardId, parseCard, type Card } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import { applyBidAction, startBidding, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand } from '../src/game.ts';
import { teamOf, type Deal } from '../src/deal.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { DEFAULT_PARAMS, LEAGUE_RULE_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';
import { makeBot } from '../../app/src/game/bots.ts';
import type { BankQuestion } from '../../app/src/learn/bidding.ts';

const HOW = process.argv[2], SAMPLES = Number(process.argv[3] ?? 200), IDS = (process.argv[4] ?? '').split(',');
const bank = JSON.parse(readFileSync(new URL('../../app/src/learn/data/after-call-bank.json', import.meta.url), 'utf8')) as BankQuestion[];
const caller = ruleBot(LEAGUE_RULE_PARAMS);
for (const q of bank.filter((x) => IDS.includes(x.id))) {
  const mine = q.hand.map(parseCard), up = parseCard(q.upcard);
  const known = new Set([...q.hand, q.upcard]);
  const rest = newDeck().filter((c) => !known.has(cardId(c)));
  const rng = createRng(27_123_000 + q.id.length * 31 + mine.length);
  const pts: [number[], number[]] = [[], []];
  const eu = [0, 0];
  for (let n = 0, seed = 1; n < SAMPLES;) {
    const r = shuffle(rest, rng), hands: Card[][] = [];
    let k = 0;
    for (let s = 0; s < 4; s++) hands[s] = s === q.seat ? mine : r.slice(k, (k += 5));
    const deal: Deal = { dealer: q.dealer, hands, upcard: up, kitty: [up, ...r.slice(k, k + 4)] };
    let b: BiddingState | null = startBidding(deal);
    for (const e of q.history) {
      // Your own calls say nothing about the hidden cards, and the bots' own rules have changed since.
      if (e.seat !== q.seat && JSON.stringify(caller.bid(bidView(b!, e.seat, [0, 0], 10))) !== JSON.stringify(e.action)) { b = null; break; }
      b = applyBidAction(b!, e.action);
    }
    if (!b) continue;
    n++;
    (['pass', 'goAlone'] as const).forEach((type, i) => {
      const bots = [0, 1, 2, 3].map((s) => HOW === 'old'
        ? monteCarloBot({ worlds: 16, params: s === q.seat ? DEFAULT_PARAMS : LEAGUE_RULE_PARAMS, seed: seed++ })
        : makeBot('hard', seed++));
      const h = finishHand(applyBidAction(b!, { type }), bots, [0, 0], 10);
      pts[i]!.push(h.result ? (h.result.team === teamOf(q.seat) ? 1 : -1) * h.result.points : 0);
      if (h.makerTricks < 3) eu[i]!++;
    });
  }
  const mean = (x: number[]) => x.reduce((a, c) => a + c, 0) / x.length;
  const d = pts[1].map((v, i) => v - pts[0][i]!), m = mean(d), se = Math.sqrt(mean(d.map((v) => (v - m) ** 2)) / d.length);
  // For the bank: means, and twice the standard error of the gap on the worse choice.
  const best = m > 0 ? 1 : 0;
  console.log('JSON ' + JSON.stringify({ id: q.id, samples: SAMPLES, means: pts.map((x) => Number(mean(x).toFixed(3))), margins: [0, 1].map((i) => (i === best ? 0 : Number((2 * se).toFixed(3)))) }));
  console.log(HOW, q.id, `pass ${mean(pts[0]).toFixed(2)} alone ${mean(pts[1]).toFixed(2)} gain ${m.toFixed(2)} ±${(1.96 * se).toFixed(2)} euchre ${eu.map((e) => Math.round((100 * e) / SAMPLES)).join('->')}`);
}
