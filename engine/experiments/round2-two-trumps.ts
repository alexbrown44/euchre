// Round two with only 2 trumps, for the dealing team (27 Dec 2026): the guide says pass, but the calling quiz
// prefers to name on several such hands. Which ones, if any?
//
// Deals are random, and league-style callers bid them. When the dealer's partner or the dealer has a turn in
// round two and no nameable suit holds 3 trumps, each suit holding exactly 2 is played out against passing, on
// the same cards with the same bot seeds. After the decision you call by the guide and the others as the league
// does ('league', like the quiz), or everyone calls like the app's bots ('app'). Naming keeps your partner.
// One line per suit: seat,relation,deal,top trumps,has Benny,Right,Left,Ace of trumps,outside Aces,outside suits,
// guide-side best suit?,pass points,name points,hand,trump
//
// Usage: node experiments/round2-two-trumps.ts [seconds=60] [level=medium|hard] [shard=0] [bids=league|app] [filter=all|cells] > file
// 'cells' keeps only the 19 kinds of hand worth League play, about the same number of each.

import { cardId, effectiveSuit, isTrump, sameColourSuit, SUITS, trumpRank } from '../src/cards.ts';
import { dealHand, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent } from '../src/game.ts';
import { DEFAULT_PARAMS, LEAGUE_RULE_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 60), LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard', SHARD = Number(process.argv[4] ?? 0);
const LEAGUE = (process.argv[5] ?? 'league') === 'league', CELLS = process.argv[6] === 'cells';
const guide = ruleBot(DEFAULT_PARAMS), other = LEAGUE ? ruleBot(LEAGUE_RULE_PARAMS) : guide;
const rng = createRng(27_122_800 + SHARD * 7919), end = Date.now() + SECONDS * 1000;
const lines: string[] = [];
/** The kind of hand, for an even share of each in League play; null for a kind left out. */
function cell(role: string, next: boolean, x: { tops: number; right: number; left: number; benny: number; ace: number; aces: number }): string | null {
  const top = x.tops === 2 ? 'two tops' : x.right ? 'Right' : x.left ? 'Left' : x.benny ? 'Benny' : 'no top', a = Math.min(x.aces, 2);
  const kind = `${role} ${next ? 'next' : 'opposite'} ${top}`;
  switch (kind) {
    case 'partner opposite Right': return `${kind} ${a}`;
    case 'partner opposite Left': case 'partner opposite Benny': case 'partner next Right': case 'dealer opposite Left': return a > 0 ? `${kind} 1+` : kind === 'partner next Right' ? `${kind} 0` : null;
    case 'partner opposite two tops': case 'partner next two tops': return `${kind} ${a > 0 ? '1+' : '0'}`;
    case 'partner opposite no top': return a === 2 ? `${kind} 2` : null;
    case 'dealer next Right': return `${kind} ${a > 0 ? '1+' : '0'}`;
    case 'dealer next no top': return x.ace && a > 0 ? `${kind}, trump Ace 1+` : null;
    case 'dealer opposite Right': return a > 0 ? `${kind} ${a}` : null;
    case 'dealer opposite two tops': return a > 0 ? `${kind} 1+` : null;
    default: return null;
  }
}
const CELL_COUNT = 19, taken = new Map<string, number>();
/** Whether to play this kind out: not if it's already ahead of the scarcest kind. */
function wanted(key: string | null): boolean {
  if (key === null) return false;
  const least = taken.size < CELL_COUNT ? 0 : Math.min(...taken.values());
  const n = taken.get(key) ?? 0;
  if (n > least + 3) return false;
  taken.set(key, n + 1);
  return true;
}
let deals = 0;
for (; Date.now() < end; deals++) {
  const deal = dealHand((deals % 4) as Seat, rng);
  if (deal.upcard.kind !== 'suited') continue;
  const down = deal.upcard.suit;
  let b: BiddingState = startBidding(deal);
  while (b.turn !== null) {
    const seat = b.turn;
    const role = seat === deal.dealer ? 'dealer' : seat === partnerOf(deal.dealer) ? 'partner' : null;
    if (b.phase === 'round2' && role) {
      const hand = deal.hands[seat]!;
      const suits = SUITS.filter((s) => s !== down).map((s) => ({ s, t: hand.filter((c) => isTrump(c, s)) }));
      const twos = suits.filter((x) => x.t.length === 2).map(({ s, t }) => {
        const has = (r: number) => (t.some((c) => trumpRank(c, s) === r) ? 1 : 0);
        const out = hand.filter((c) => !isTrump(c, s));
        const benny = t.some((c) => c.kind === 'benny') ? 1 : 0;
        return { s, benny, right: has(7), left: has(6), ace: has(5), tops: benny + has(7) + has(6),
          aces: out.filter((c) => c.kind === 'suited' && c.rank === 'A').length, voids: new Set(out.map((c) => effectiveSuit(c, s))).size };
      });
      const chosen = suits.some((x) => x.t.length >= 3) ? [] : twos.filter((x) => !CELLS || wanted(cell(role, x.s === sameColourSuit(down), x)));
      if (chosen.length > 0) {
        const play = (a: BidAction) => {
          const bots: Agent[] = [0, 1, 2, 3].map((k) => {
            const p = makeBot(LEVEL, SHARD * 10_000_000 + deals * 10 + k), c = k === seat ? guide : other;
            return { name: 'x', bid: (v) => c.bid(v), play: (v) => p.play(v) };
          });
          const h = finishHand(applyBidAction(b, a), bots, [0, 0], 10);
          return h.result ? (h.result.team === teamOf(seat) ? 1 : -1) * h.result.points : 0;
        };
        const pass = play({ type: 'pass' });
        for (const x of chosen) {
          const name = play({ type: 'name', suit: x.s, alone: false });
          lines.push([role, x.s === sameColourSuit(down) ? 'next' : 'opposite', `${SHARD}-${deals}`, x.tops, x.benny, x.right, x.left, x.ace, x.aces, x.voids, pass, name, hand.map(cardId).join(' '), x.s].join(','));
        }
      }
    }
    b = applyBidAction(b, other.bid(bidView(b, seat, [0, 0], 10)));
  }
}
console.log(lines.join('\n'));
if (CELLS) console.error([...taken].map(([k, n]) => `${k}: ${n}`).join('; '));
console.error(`${LEVEL} ${SHARD}: ${deals} deals, ${lines.length} lines`);
