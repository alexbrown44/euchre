// Re-tests from Alex's review of the calling quiz (2 Dec 2026). On the quiz hands where the guide's
// rule of thumb and the simulator disagreed, Alex's verdicts pointed at three rules:
//
//   updown  The dealer's partner calls Up and Down only with 4+ trumps. Alex would call it with 3
//           including both Bowers and an off-suit Ace (quiz Q5, Q50).
//   alone2  In round two, go alone only with 4+ trumps. Alex would go alone with 3 strong ones
//           (Q48, Q82) but not with others (Q9, Q43, Q65).
//   next2   With 2 trumps in next, the guide says naming is fine with an off-suit Ace. Alex would
//           pass (Q58, Q60).
//
// Ordinary deals, bid by league-calibrated bots. At each decision that fits one of these, the
// hand is played out both ways from the same position, with the League bot's card play (Monte
// Carlo, imagined deals that fit the calls) for all four players. Results are grouped by the
// hand's shape.
//
// Usage:
//   node experiments/alex-review.ts run [deals=10000] [firstDeal=0] [worlds=20]
//   node experiments/alex-review.ts combine results/alex-review-from*.json

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isTrump, sameColourSuit, SUITS, trumpRank, type Card, type Suit } from '../src/cards.ts';
import { dealHand, leftOf, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent } from '../src/game.ts';
import { LEAGUE_RULE_PARAMS } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';

/** Paired results: `b` minus `a` is the gain from the bolder choice. */
interface Stat { n: number; a: number; b: number; sq: number }
type Results = Record<string, Stat>; // key = test|group

// Trump ranks: 8 Benny, 7 Right Bower, 6 Left Bower, 5 Ace (see cards.ts trumpRank).
function shape(hand: readonly Card[], trump: Suit) {
  const t = hand.filter((c) => isTrump(c, trump));
  const ranks = t.map((c) => trumpRank(c, trump));
  return {
    n: t.length,
    bowers: ranks.filter((r) => r === 7 || r === 6).length,
    tops: ranks.filter((r) => r >= 6).length, // Benny, Right, Left
    trumpAce: ranks.includes(5),
    offAce: hand.some((c) => c.kind === 'suited' && c.rank === 'A' && !isTrump(c, trump)),
  };
}

function run(deals: number, first: number, worlds: number): void {
  const results: Results = {};
  const add = (key: string, a: number, b: number) => {
    const s = (results[key] ??= { n: 0, a: 0, b: 0, sq: 0 });
    s.n++; s.a += a; s.b += b; s.sq += (b - a) ** 2;
  };
  const rng = createRng(23_000_000 + first);
  let seed = first * 1000;
  const players = (): Agent[] => [0, 1, 2, 3].map(() => monteCarloBot({ worlds, params: LEAGUE_RULE_PARAMS, seed: seed++, fitCalls: true }));
  const bidder = monteCarloBot({ params: LEAGUE_RULE_PARAMS });

  for (let i = first; i < first + deals; i++) {
    const dealer = (i % 4) as Seat;
    const deal = dealHand(dealer, rng);
    if (deal.upcard.kind !== 'suited') continue;
    const up = deal.upcard.suit;
    const left = leftOf(dealer);
    const partner = partnerOf(dealer);
    const right = partnerOf(left);
    const branch = (state: BiddingState, action: BidAction, seat: Seat): number => {
      const h = finishHand(applyBidAction(state, action), players(), [0, 0], 10);
      return !h.result ? 0 : h.result.team === teamOf(seat) ? h.result.points : -h.result.points;
    };

    let b = startBidding(deal);
    while (b.turn !== null) {
      const seat = b.turn;
      const hand = deal.hands[seat]!;

      // 1. Up and Down: the dealer's partner in round one, 3+ trumps in the upcard's suit.
      if (b.phase === 'round1' && seat === partner) {
        const s = shape(hand, up);
        if (s.n >= 3) {
          const key = `updown|${s.n >= 4 ? '4+' : '3'} trumps|${s.bowers === 2 ? 'both Bowers' : s.bowers === 1 ? 'one Bower' : 'no Bower'}|${s.offAce ? 'off-suit Ace' : 'no off-suit Ace'}`;
          add(key, branch(b, { type: 'pass' }, seat), branch(b, { type: 'orderUp', alone: true }, seat));
        }
      }

      // 2. Round-two loners: any player naming a suit with 3+ trumps, alone or with a partner.
      if (b.phase === 'round2') {
        for (const suit of SUITS.filter((x) => x !== up)) {
          const s = shape(hand, suit);
          if (s.n < 3) continue;
          const key = `alone2|${s.n >= 4 ? '4+' : '3'} trumps|${s.tops >= 2 ? '2+ of Benny/Bowers' : s.tops === 1 ? '1 of Benny/Bowers' : 'none of Benny/Bowers'}|${s.trumpAce ? 'trump Ace' : 'no trump Ace'}|${s.offAce ? 'off-suit Ace' : 'no off-suit Ace'}`;
          add(key, branch(b, { type: 'name', suit, alone: false }, seat), branch(b, { type: 'name', suit, alone: true }, seat));
        }
      }

      // 3. Next with exactly 2 trumps, for the non-dealing team in round two: pass or name it.
      if (b.phase === 'round2' && (seat === left || seat === right)) {
        const next = sameColourSuit(up);
        const s = shape(hand, next);
        if (s.n === 2) {
          const key = `next2|${seat === left ? 'Left of dealer' : 'Right of dealer'}|${s.tops >= 1 ? 'a Benny or Bower' : 'no Benny or Bower'}|${s.offAce ? 'off-suit Ace' : 'no off-suit Ace'}`;
          add(key, branch(b, { type: 'pass' }, seat), branch(b, { type: 'name', suit: next, alone: false }, seat));
        }
      }

      b = applyBidAction(b, bidder.bid(bidView(b, seat, [0, 0], 10)));
    }
  }
  mkdirSync('results', { recursive: true });
  writeFileSync(`results/alex-review-from${first}.json`, JSON.stringify(results));
}

function combine(files: string[]): void {
  const all: Results = {};
  for (const f of files) {
    for (const [k, s] of Object.entries(JSON.parse(readFileSync(f, 'utf8')) as Results)) {
      const t = (all[k] ??= { n: 0, a: 0, b: 0, sq: 0 });
      t.n += s.n; t.a += s.a; t.b += s.b; t.sq += s.sq;
    }
  }
  const fmt = (x: number) => (x >= 0 ? '+' : '') + x.toFixed(2);
  const row = (k: string, s: Stat) => {
    const g = (s.b - s.a) / s.n;
    const se = Math.sqrt(Math.max(0, s.sq / s.n - g * g) / s.n);
    const sig = s.n >= 50 && Math.abs(g) > 2 * se;
    return `| ${k.split('|').slice(1).join(' · ')} | ${s.n.toLocaleString()} | ${fmt(s.a / s.n)} | ${fmt(s.b / s.n)} | ${sig ? `**${fmt(g)}**` : fmt(g)} ±${(2 * se).toFixed(2)} |\n`;
  };
  const section = (test: string, title: string, a: string, b: string) => {
    let out = `\n## ${title}\n\n| Hand | Hands | ${a} | ${b} | Gain from ${b.toLowerCase()} |\n|---|---:|---:|---:|---:|\n`;
    for (const k of Object.keys(all).filter((k) => k.startsWith(test + '|')).sort()) out += row(k, all[k]!);
    return out;
  };
  let out = `# Re-tests from Alex's quiz review (Dec 2026)\n\nAverage net points per hand for the player's team, both choices played out from the same position (League bot card play for everyone). Bold = outside the measuring error (2 standard errors, shown as ±).\n`;
  out += section('updown', "1. Up and Down: the dealer's partner in round one", 'Pass', 'Up and Down');
  out += section('alone2', '2. Going alone in round two', 'With partner', 'Alone');
  out += section('next2', '3. Two trumps in next (round two, non-dealing team)', 'Pass', 'Name next');
  mkdirSync('results', { recursive: true });
  writeFileSync('results/alex-review.md', out);
  console.log(out);
}

if (process.argv[2] === 'combine') combine(process.argv.slice(3));
else run(Number(process.argv[3] ?? 10_000), Number(process.argv[4] ?? 0), Number(process.argv[5] ?? 20));
