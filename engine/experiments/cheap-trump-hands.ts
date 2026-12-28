// League bots, one hand at a time: the same deal is played by today's League bots, and again with one team
// following each version of the rule against bigger trumps than needed (Alex, 28 Dec 2026). The same deals and
// the same random numbers are used each time, so only the rule makes a difference. Points are for the team with
// the rule, more than the same team scored without it. Arms are as in experiments/cheap-trump-games.ts.
//
// Usage: node experiments/cheap-trump-hands.ts [seconds=60] [shard=0] [arms=best/off,best/best,always/always]
// Prints one JSON line; add shards together with experiments/outside-lead-sum.ts.

import { chooseFirstDealer, dealHand } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Agent, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { DEFAULT_PARAMS, type CheapTrump } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';

const SECONDS = Number(process.argv[2] ?? 60), SHARD = Number(process.argv[3] ?? 0);
const ARMS = (process.argv[4] ?? 'best/off,best/best,always/always').split(',');
const score: Score = [0, 0];

const make = (arm: string, seed: number): Agent => {
  const [rule, inner] = arm.split('/').map((x) => (x === 'off' ? undefined : (x as CheapTrump)));
  return monteCarloBot({
    worlds: 40, params: { ...DEFAULT_PARAMS, cheapTrump: inner }, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true,
    bestOutsideLead: true, leavePartnersAce: true, keepOutsideAce: true, lastTrumpsFirst: true, cheapTrump: rule,
  });
};

const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => { const g = (groups[key] ??= [0, 0, 0]); g[0]++; g[1] += d; g[2] += d * d; };
const counts: Record<string, number> = {};
const rng = createRng(28_122_655 + SHARD * 7919);
const caller = make('off/off', 1);
const end = Date.now() + SECONDS * 1000;
let hands = 0;
for (; Date.now() < end; hands++) {
  const deal = dealHand(chooseFirstDealer(rng), rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, caller.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  const contract = contractOf(b), team = hands % 2;
  const run = (arm: string) => {
    const bots = [0, 1, 2, 3].map((s) => make(s % 2 === team ? arm : 'off/off', 5_000_000 + SHARD * 1_000_000 + hands * 4 + s));
    let s = startPlay(contract, deal.dealer);
    while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(playView(s, s.turn, score, 10, deal.upcard, b.history)));
    const r = scoreHand(contract, makerTricks(s));
    return r.team === team ? r.points : -r.points;
  };
  const now = run('off/off'), side = contract.makerTeam === team ? 'makers' : 'defenders';
  for (const arm of ARMS) {
    const d = run(arm) - now;
    add(arm, d); add(`${arm} | ${side}`, d);
    if (d !== 0) counts[`${arm} changed the score`] = (counts[`${arm} changed the score`] ?? 0) + 1;
  }
}
console.log(JSON.stringify({ level: 'hard', hands, counts, groups }));
