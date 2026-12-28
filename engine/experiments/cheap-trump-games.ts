// Whole games: bots that don't win a trick with a bigger trump than needed, against the same bots as they were
// (Alex, 28 Dec 2026). Seats swap every game.
//   arm: <rule>/<playouts>, each off | sure | best | always. For Regular bots only the first counts. For League bots
//   the first is the bot's own fixed rule, the second the rule its imagined players follow.
//
// Usage: node experiments/cheap-trump-games.ts [level=medium|hard] [arm=always/always] [seconds=60] [shard=0] [against=off/off]
// Prints one JSON line, so batches can run side by side.

import { createRng } from '../src/rng.ts';
import { playGame, type Agent } from '../src/game.ts';
import { DEFAULT_PARAMS, ruleBot, type CheapTrump } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';

const LEVEL = process.argv[2] ?? 'medium', ARM = process.argv[3] ?? 'always/always';
const SECONDS = Number(process.argv[4] ?? 60), SHARD = Number(process.argv[5] ?? 0), AGAINST = process.argv[6] ?? 'off/off';

const make = (arm: string, seed: number): Agent => {
  const [rule, inner] = arm.split('/').map((x) => (x === 'off' ? undefined : (x as CheapTrump)));
  if (LEVEL === 'medium') return ruleBot({ ...DEFAULT_PARAMS, cheapTrump: rule });
  return monteCarloBot({
    worlds: 40, params: { ...DEFAULT_PARAMS, cheapTrump: inner }, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true,
    bestOutsideLead: true, leavePartnersAce: true, keepOutsideAce: true, lastTrumpsFirst: true, cheapTrump: rule,
  });
};

let wins = 0, points = 0, games = 0;
const end = Date.now() + SECONDS * 1000;
for (let g = SHARD * 1_000_000; Date.now() < end; g++, games++) {
  const rule = make(ARM, 1000 + g), now = make(AGAINST, 1000 + g);
  const ruleNS = g % 2 === 0;
  const game = playGame({ agents: ruleNS ? [rule, now, rule, now] : [now, rule, now, rule], target: 10, rng: createRng(g) });
  if ((game.winner === 0) === ruleNS) wins++;
  const [ns, ew] = game.score;
  points += ruleNS ? ns - ew : ew - ns;
}
console.log(JSON.stringify({ level: LEVEL, arm: ARM, against: AGAINST, games, wins, points }));
