// Benchmarks for the app's statistics page ("Your record", Dec 2026): how often League bots,
// playing each other, call trump, are euchred when they call, euchre the other side's calls, and
// march their loners. Every seat is counted as a player, as the app counts the player in seat 0.
//
// Usage: node experiments/record-benchmarks.ts [games=500] [firstGame=0] [target=10]
// Prints progress to stderr every 25 games, then one JSON line of counts, so batches can run side
// by side and be added up.

import { createRng } from '../src/rng.ts';
import { playGame } from '../src/game.ts';
import { teamOf, type Seat } from '../src/deal.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';

const GAMES = Number(process.argv[2] ?? 500);
const FIRST = Number(process.argv[3] ?? 0);
const TARGET = Number(process.argv[4] ?? 10);

const t = {
  games: 0,
  /** Player-hands: every hand dealt, once for each of the 4 players. */
  hands: 0,
  calls: 0,
  callsEuchred: 0,
  /** Calls made by the other side, seen by each defending player. */
  oppCalls: 0,
  oppCallsEuchred: 0,
  loners: 0,
  lonersMarched: 0,
};

for (let g = FIRST; g < FIRST + GAMES; g++) {
  const agents = ([0, 1, 2, 3] as Seat[]).map((i) =>
    monteCarloBot({ worlds: 40, params: DEFAULT_PARAMS, seed: 5000 + g * 10 + i, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true }, 'League'),
  );
  const game = playGame({ agents, target: TARGET, rng: createRng(900_000 + g) });
  t.games++;
  for (const h of game.hands) {
    for (const seat of [0, 1, 2, 3] as Seat[]) {
      t.hands++;
      const c = h.contract;
      if (!c || !h.result) continue;
      const euchred = h.makerTricks < 3;
      if (c.maker === seat) {
        t.calls++;
        if (euchred) t.callsEuchred++;
      }
      if (c.makerTeam !== teamOf(seat)) {
        t.oppCalls++;
        if (euchred) t.oppCallsEuchred++;
      }
      if (c.makerLoner === seat) {
        t.loners++;
        if (h.makerTricks === 5) t.lonersMarched++;
      }
    }
  }
  if ((g - FIRST + 1) % 25 === 0) process.stderr.write(`${g - FIRST + 1}/${GAMES}\n`);
}

console.log(JSON.stringify(t));
