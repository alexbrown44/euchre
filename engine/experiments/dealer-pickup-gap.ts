// The bots pick up as dealer more often than the strategy guide says (Alex, 21 Dec 2026, after
// experiments/deal-fairness.ts showed the deals are fair). Who's right?
//
// Deals as the app does. The bots bid until it's the dealer's turn in round one with everyone
// else having passed. If the dealer bot would pick up (not alone) but the guide says pass, the
// position is branched: pick up, or pass (and the bidding carries on into round two). Both are
// played out to the end of the hand by the chosen bots, with the same seeds. Result: the dealer's
// team's points, pick up minus pass, grouped by the dealer's hand after picking up.
//
// The guide's round-one dealer rule (STRATEGY_GUIDE.md, "Dealer"): pick up with 3+ trumps; with
// the Right Bower + 1, unless the three outside cards are in three different suits; otherwise
// pass (2 trumps, or the Benny with only 2 trumps).
//
// Usage: node experiments/dealer-pickup-gap.ts [deals=200000] [level=medium|hard] [repeats=1]

import { isRightBower, isTrump, effectiveSuit, type Card, type Suit } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, teamOf } from '../src/deal.ts';
import { applyBidAction, startBidding, type BiddingState } from '../src/bidding.ts';
import { finishHand, bidView } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { bestAfterPickup } from '../src/bots/evaluate.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const DEALS = Number(process.argv[2] ?? 200_000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const REPEATS = Number(process.argv[4] ?? 1);

/** The guide's rule, on the dealer's hand after picking up and discarding. */
function guidePicksUp(after: readonly Card[], trump: Suit): boolean {
  const trumps = after.filter((c) => isTrump(c, trump));
  if (trumps.length >= 3) return true;
  if (trumps.length === 2 && trumps.some((c) => isRightBower(c, trump))) {
    const outside = new Set(after.filter((c) => !isTrump(c, trump)).map((c) => effectiveSuit(c, trump)));
    return outside.size < 3;
  }
  return false;
}

function shape(after: readonly Card[], trump: Suit): string {
  const trumps = after.filter((c) => isTrump(c, trump));
  const tops = trumps.filter((c) => c.kind === 'benny' || (c.kind === 'suited' && c.rank === 'J')).map((c) => (c.kind === 'benny' ? 'Benny' : isRightBower(c, trump) ? 'Right' : 'Left'));
  const aces = after.filter((c) => !isTrump(c, trump) && c.kind === 'suited' && c.rank === 'A').length;
  const outside = new Set(after.filter((c) => !isTrump(c, trump)).map((c) => effectiveSuit(c, trump))).size;
  return `${trumps.length} trumps${tops.length ? ` (${tops.join('+')})` : ''}, ${outside} outside suit${outside === 1 ? '' : 's'}${aces ? `, ${aces} Ace${aces > 1 ? 's' : ''}` : ''}`;
}

interface G { n: number; d: number; dd: number }
const groups = new Map<string, G>();
const add = (k: string, d: number) => {
  const g = groups.get(k) ?? { n: 0, d: 0, dd: 0 };
  g.n++; g.d += d; g.dd += d * d;
  groups.set(k, g);
};

const judge = makeBot('medium', 1); // the bidding up to the dealer's turn, and the bot dealer's choice
let reached = 0, botUp = 0, guideUp = 0, gap = 0;
const rng = createRng(21_122_026);
for (let i = 0; i < DEALS; i++) {
  const dealer = chooseFirstDealer(rng);
  const deal = dealHand(dealer, rng);
  if (deal.upcard.kind !== 'suited') continue;
  const trump = deal.upcard.suit;
  let b: BiddingState = startBidding(deal);
  let ok = true;
  while (b.turn !== dealer) {
    const a = judge.bid(bidView(b, b.turn!, [0, 0], 10));
    if (a.type !== 'pass') { ok = false; break; }
    b = applyBidAction(b, a);
  }
  if (!ok || b.phase !== 'round1') continue;
  reached++;
  const choice = judge.bid(bidView(b, dealer, [0, 0], 10));
  const after = bestAfterPickup(deal.hands[dealer]!, deal.upcard, trump);
  const guide = guidePicksUp(after, trump);
  const bot = choice.type === 'orderUp';
  if (bot) botUp++;
  if (guide) guideUp++;
  if (!bot || guide || choice.type !== 'orderUp' || choice.alone) continue;
  gap++;
  let diff = 0;
  for (let r = 0; r < REPEATS; r++) {
    const seed = 50_000_000 + i * 10 + r;
    const agents = [0, 1, 2, 3].map((k) => makeBot(LEVEL, seed + k));
    const net = (s: BiddingState) => {
      const h = finishHand(s, agents, [0, 0], 10);
      return h.result ? (h.result.team === teamOf(dealer) ? h.result.points : -h.result.points) : 0;
    };
    diff += net(applyBidAction(b, { type: 'orderUp', alone: false })) - net(applyBidAction(b, { type: 'pass' }));
  }
  diff /= REPEATS;
  add('ALL where the bot picks up and the guide passes', diff);
  add(shape(after, trump), diff);
  if (gap % 500 === 0) process.stderr.write(`${gap} branched (${i + 1}/${DEALS} deals)\n`);
}

const pc = (x: number) => `${((100 * x) / reached).toFixed(1)}%`;
console.log(`${LEVEL} bots. Dealer's turn reached with all passing: ${reached}. Bot picks up ${pc(botUp)}, guide picks up ${pc(guideUp)}, bot up but guide passes ${pc(gap)}.`);
console.log('pick up minus pass, points for the dealer\'s team:');
for (const [k, g] of [...groups].sort((a, b) => b[1].n - a[1].n)) {
  if (g.n < 200) continue;
  const m = g.d / g.n;
  const se = Math.sqrt(Math.max(0, g.dd / g.n - m * m) / g.n);
  console.log(`  ${k.padEnd(52)} n=${String(g.n).padStart(6)}  ${m >= 0 ? '+' : ''}${m.toFixed(3)} (±${(1.96 * se).toFixed(3)})`);
}
