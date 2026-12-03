// The app's three bot levels against each other (Alex's question, 3 Dec 2026: how much better is
// each level than the others?). The bots are exactly as the app makes them (app/src/game/bots.ts).
// Each game is one team of level A against one team of level B, swapping seats every game.
//
// Usage: node experiments/levels.ts A B [games=1000] [firstGame=0]
//   A, B: easy (Beginner), medium (Regular) or hard (League)
// Prints progress to stderr, then one JSON line, so batches can run side by side and be added up.

import { createRng } from '../src/rng.ts';
import { playGame, type Agent } from '../src/game.ts';
import { makeBot, type Difficulty } from '../../app/src/game/bots.ts';

const A = process.argv[2] as Difficulty;
const B = process.argv[3] as Difficulty;
const GAMES = Number(process.argv[4] ?? 1000);
const FIRST = Number(process.argv[5] ?? 0);
const TARGET = 10;

let aWins = 0;
let hands = 0;
let aPoints = 0; // points scored by A's team, minus B's, over all hands
for (let g = FIRST; g < FIRST + GAMES; g++) {
  // Fresh bots each game, seeded by the game, so batches don't depend on each other.
  const a: Agent = makeBot(A, 10_000 + g);
  const b: Agent = makeBot(B, 20_000 + g);
  const aNS = g % 2 === 0;
  const game = playGame({ agents: aNS ? [a, b, a, b] : [b, a, b, a], target: TARGET, rng: createRng(500_000 + g) });
  if ((game.winner === 0) === aNS) aWins++;
  hands += game.hands.length;
  const [ns, ew] = game.score;
  aPoints += aNS ? ns - ew : ew - ns;
  if ((g - FIRST + 1) % 100 === 0) process.stderr.write(`${A} v ${B}: ${g - FIRST + 1}/${GAMES}\n`);
}

console.log(JSON.stringify({ a: A, b: B, games: GAMES, aWins, hands, aPoints }));
