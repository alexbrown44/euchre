// Does playing it safe pay? (Alex, 21 Dec 2026: new players call cautiously for fear of being
// euchred, and that lets the other side call more.) A "cautious" team, whose bots need a
// stronger hand to call trump (every calling threshold raised by DELTA strength points, about
// half a trump), plays the normal Regular bots, swapping sides every game. Reports games won, and
// per hand: how often each side makes trump, gets euchred, and the points each side scores.
//
// Usage: node experiments/cautious-calling.ts [games=20000] [delta=1.5]

import { createRng } from '../src/rng.ts';
import { playGame } from '../src/game.ts';
import { teamOf } from '../src/deal.ts';
import { DEFAULT_PARAMS, ruleBot, type RuleBotParams } from '../src/bots/ruleBot.ts';

const GAMES = Number(process.argv[2] ?? 20_000);
const DELTA = Number(process.argv[3] ?? 1.5);

const cautiousParams: RuleBotParams = {
  ...DEFAULT_PARAMS,
  orderThreshold: DEFAULT_PARAMS.orderThreshold + DELTA,
  dealerPickupThreshold: DEFAULT_PARAMS.dealerPickupThreshold + DELTA,
  upAndDownThreshold: DEFAULT_PARAMS.upAndDownThreshold + DELTA,
  round2: Object.fromEntries(Object.entries(DEFAULT_PARAMS.round2).map(([k, v]) => [k, { ...v, name: v.name + DELTA }])) as RuleBotParams['round2'],
};
const cautious = ruleBot(cautiousParams, 'cautious');
const normal = ruleBot(DEFAULT_PARAMS, 'normal');

let wins = 0, hands = 0, thrown = 0;
const made = { cautious: 0, normal: 0 }, euchred = { cautious: 0, normal: 0 }, points = { cautious: 0, normal: 0 };
for (let g = 0; g < GAMES; g++) {
  const cNS = g % 2 === 0;
  const agents = cNS ? [cautious, normal, cautious, normal] : [normal, cautious, normal, cautious];
  const game = playGame({ agents, target: 10, rng: createRng(g) });
  const cTeam = cNS ? 0 : 1;
  if (game.winner === cTeam) wins++;
  for (const h of game.hands) {
    hands++;
    if (!h.contract || !h.result) { thrown++; continue; }
    const makerSide = teamOf(h.contract.maker) === cTeam ? 'cautious' : 'normal';
    made[makerSide]++;
    if (h.result.outcome === 'euchre' || h.result.outcome === 'loneDefenderEuchre') euchred[makerSide]++;
    points[h.result.team === cTeam ? 'cautious' : 'normal'] += h.result.points;
  }
}
const pc = (x: number, of = hands) => `${((100 * x) / of).toFixed(1)}%`;
const p = wins / GAMES;
console.log(`Cautious (+${DELTA}) won ${pc(wins, GAMES)} of ${GAMES} games (±${(196 * Math.sqrt((p * (1 - p)) / GAMES)).toFixed(1)}%).`);
console.log(`Per hand: cautious team made trump ${pc(made.cautious)}, normal team ${pc(made.normal)}, thrown in ${pc(thrown)}.`);
console.log(`Euchred when calling: cautious ${pc(euchred.cautious, made.cautious)}, normal ${pc(euchred.normal, made.normal)}.`);
console.log(`Points per hand: cautious ${(points.cautious / hands).toFixed(3)}, normal ${(points.normal / hands).toFixed(3)}.`);
