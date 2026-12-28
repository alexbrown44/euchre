// Adds up the batches of experiments/cheap-trump-games.ts. Usage: node experiments/cheap-trump-sum.ts file...
import { readFileSync } from 'node:fs';
const t: Record<string, { games: number; wins: number; points: number }> = {};
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  const g = (t[`${j.level} ${j.arm} against ${j.against}`] ??= { games: 0, wins: 0, points: 0 });
  g.games += j.games; g.wins += j.wins; g.points += j.points;
}
for (const [k, g] of Object.entries(t)) {
  const p = g.wins / g.games;
  console.log(`${k.padEnd(42)} ${g.games} games  ${(100 * p).toFixed(1)}% ±${(196 * Math.sqrt((p * (1 - p)) / g.games)).toFixed(1)}  points ${(g.points / g.games).toFixed(2)} a game`);
}
