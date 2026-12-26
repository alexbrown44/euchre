// Whole games: bots with the outside-lead rules (step 152) against the same bots without them.
//   medium: a loner without a sure outside card leads their best, not their lowest.
//   hard: the same, plus the makers lead an outside Ace when they go outside holding one.
// Seats swap every game.
//
// Usage: node experiments/outside-lead-games.ts [level=medium|hard] [games=1000] [firstGame=0]
// Prints one JSON line, so batches can run side by side.

import { createRng } from '../src/rng.ts';
import { playGame, type Agent } from '../src/game.ts';
import { DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';

const LEVEL = process.argv[2] ?? 'medium';
const GAMES = Number(process.argv[3] ?? 1000);
const FIRST = Number(process.argv[4] ?? 0);

const make = (rules: boolean, seed: number): Agent => {
  const params = { ...DEFAULT_PARAMS, lonerBestOutside: rules };
  return LEVEL === 'medium'
    ? ruleBot(params)
    : monteCarloBot({ worlds: 40, params, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true, bestOutsideLead: rules });
};

let wins = 0, points = 0;
for (let g = FIRST; g < FIRST + GAMES; g++) {
  const rule = make(true, 1000 + g), now = make(false, 1000 + g);
  const ruleNS = g % 2 === 0;
  const game = playGame({ agents: ruleNS ? [rule, now, rule, now] : [now, rule, now, rule], target: 10, rng: createRng(g) });
  if ((game.winner === 0) === ruleNS) wins++;
  const [ns, ew] = game.score;
  points += ruleNS ? ns - ew : ew - ns;
}
console.log(JSON.stringify({ level: LEVEL, games: GAMES, first: FIRST, wins, points }));
