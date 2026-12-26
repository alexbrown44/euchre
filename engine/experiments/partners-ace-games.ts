// Whole games: the League bot with Alex's rule (never trump your partner's outside Ace, 26 Dec 2026;
// leavePartnersAce in src/bots/monteCarlo.ts) against the League bot without it. Seats swap every game.
//
// Usage: node experiments/partners-ace-games.ts [games=1000] [firstGame=0]
// Prints one JSON line, so batches can run side by side.

import { createRng } from '../src/rng.ts';
import { playGame, type Agent } from '../src/game.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';

const GAMES = Number(process.argv[2] ?? 1000);
const FIRST = Number(process.argv[3] ?? 0);

const make = (rule: boolean, seed: number): Agent => monteCarloBot({
  worlds: 40, params: DEFAULT_PARAMS, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true, bestOutsideLead: true, leavePartnersAce: rule,
});

let wins = 0, points = 0;
for (let g = FIRST; g < FIRST + GAMES; g++) {
  const rule = make(true, 1000 + g), now = make(false, 1000 + g);
  const ruleNS = g % 2 === 0;
  const game = playGame({ agents: ruleNS ? [rule, now, rule, now] : [now, rule, now, rule], target: 10, rng: createRng(g) });
  if ((game.winner === 0) === ruleNS) wins++;
  const [ns, ew] = game.score;
  points += ruleNS ? ns - ew : ew - ns;
}
console.log(JSON.stringify({ games: GAMES, first: FIRST, wins, points }));
