// Are the app's deals fair to every seat? (Alex, 21 Dec 2026: "the East-West hands seem better than
// mine and my partner's".) Deals exactly as the app does (app/src/game/table.ts): a random game
// seed, the first dealer chosen by dealing for a Jack, then each hand shuffled with
// createRng(seed * 7919 + handNumber), the deal passing to the left. Counts, for each seat, how
// often it holds the Benny, Jacks and Aces, how many trumps its best suit would give, and how often
// that's 3 or more. Seat 0 is you, 2 your partner, 1 West, 3 East.
//
// Usage: node experiments/deal-fairness.ts [games=200000] [handsPerGame=12]

import { isTrump, SUITS, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, leftOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';

const GAMES = Number(process.argv[2] ?? 200_000);
const HANDS = Number(process.argv[3] ?? 12);

const bestSuitTrumps = (hand: readonly Card[]) => Math.max(...SUITS.map((s) => hand.filter((c) => isTrump(c, s)).length));

interface Tally { n: number; benny: number; jacks: number; aces: number; trumps: number; three: number; dealt: number }
const seats: Tally[] = [0, 1, 2, 3].map(() => ({ n: 0, benny: 0, jacks: 0, aces: 0, trumps: 0, three: 0, dealt: 0 }));

for (let g = 0; g < GAMES; g++) {
  const seed = Math.floor(Math.random() * 2 ** 31);
  let dealer: Seat = chooseFirstDealer(createRng(seed));
  for (let h = 1; h <= HANDS; h++) {
    const deal = dealHand(dealer, createRng(seed * 7919 + h));
    seats[dealer]!.dealt++;
    deal.hands.forEach((hand, s) => {
      const t = seats[s]!;
      t.n++;
      for (const c of hand) {
        if (c.kind === 'benny') t.benny++;
        else if (c.rank === 'J') t.jacks++;
        else if (c.rank === 'A') t.aces++;
      }
      const b = bestSuitTrumps(hand);
      t.trumps += b;
      if (b >= 3) t.three++;
    });
    dealer = leftOf(dealer);
  }
}

const NAMES = ['You', 'West', 'Partner', 'East'];
// Expected per hand: Benny 5/25 = 0.2; Jacks 4×5/25 = 0.8; Aces 0.8.
console.log('seat     dealt   Benny   Jacks   Aces    best-suit trumps   3+ trumps');
seats.forEach((t, s) => {
  const p = t.three / t.n;
  console.log(
    `${NAMES[s]!.padEnd(8)} ${(t.dealt / (GAMES * HANDS) * 100).toFixed(2)}%  ${(t.benny / t.n).toFixed(4)}  ${(t.jacks / t.n).toFixed(4)}  ${(t.aces / t.n).toFixed(4)}  ${(t.trumps / t.n).toFixed(4)}             ${(p * 100).toFixed(2)}% (±${(196 * Math.sqrt(p * (1 - p) / t.n)).toFixed(2)})`,
  );
});
const team = (a: number, b: number) => (seats[a]!.three + seats[b]!.three) / (seats[a]!.n + seats[b]!.n);
console.log(`3+ trumps: your team ${(team(0, 2) * 100).toFixed(2)}%, West-East ${(team(1, 3) * 100).toFixed(2)}%  (${GAMES * HANDS} hands)`);
