// Defending alone with exactly 3 trumps (27 Dec 2026): is "3 trumps including a top trump" enough, or
// should the guide ask for outside Aces too?
//
// Deals are random, and the bots bid them. Whenever a defender with exactly 3 trumps still has a turn
// after the call and nobody has defended alone, the hand is played out twice on the same cards with the
// same bot seeds: pass, and defend alone. Points are net for the defenders. One line per decision, so
// the hands can be grouped afterwards (defend-alone-three-sum.ts). A dealer made to pick up is judged
// on the hand after picking up and discarding, as in Finding 3.
//
// Usage: node experiments/defend-alone-three.ts [seconds=60] [level=medium|hard] [shard=0] [bids=app|league] > file

import { cardId } from '../src/cards.ts';
import { dealHand, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, legalBidActions, startBidding, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand } from '../src/game.ts';
import { LEAGUE_RULE_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { bestAfterPickup, features } from '../src/bots/evaluate.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 60);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const rng = createRng(27_122_100 + SHARD * 7919);
// 'league' bids as the league does (LEAGUE_RULE_PARAMS, as in the quiz questions); 'app' bids like the app's bots.
const BIDS = process.argv[5] ?? 'app';
const bidders = [0, 1, 2, 3].map((k) => (BIDS === 'league' ? ruleBot(LEAGUE_RULE_PARAMS) : makeBot('medium', k + 1)));

const start = performance.now();
let deals = 0;
for (; performance.now() - start < SECONDS * 1000; deals++) {
  const deal = dealHand((deals % 4) as Seat, rng);
  let s: BiddingState = startBidding(deal);
  while (s.turn !== null) {
    const seat = s.turn;
    if (
      s.phase === 'afterCall' && s.maker !== null && teamOf(seat) !== teamOf(s.maker) && s.loneDefender === null &&
      legalBidActions(s).some((a) => a.type === 'goAlone')
    ) {
      const trump = s.trump!;
      const picksUp = seat === deal.dealer && s.dealerPicksUp;
      const hand = picksUp ? bestAfterPickup(deal.hands[seat]!, deal.upcard, trump) : deal.hands[seat]!;
      const f = features(hand, trump);
      // League play is slow, so it skips hands without a top trump or two outside Aces (a clear pass).
      if (f.trumps === 3 && (LEVEL === 'medium' || f.topTrumps > 0 || f.offAces > 1)) {
        const play = (type: 'pass' | 'goAlone') => {
          const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + deals * 10 + k));
          const h = finishHand(applyBidAction(s, { type }), bots, [0, 0], 10);
          return { pts: h.result ? (h.result.team === teamOf(seat) ? 1 : -1) * h.result.points : 0, makers: h.makerTricks };
        };
        const p = play('pass'), a = play('goAlone');
        const outside = hand.filter((c) => c.kind === 'suited' && c.rank === 'A' && c.suit !== trump).length;
        const trumpAce = hand.some((c) => c.kind === 'suited' && c.rank === 'A' && c.suit === trump);
        console.log(JSON.stringify({
          level: LEVEL, shard: SHARD, id: deals, vs: s.makerLoner === null ? 'two' : 'loner', trump, hand: hand.map(cardId).join(' '),
          tops: f.topTrumps, benny: f.benny, trumpAce, aces: outside, dealer: seat === deal.dealer, partnerDeals: partnerOf(seat) === deal.dealer,
          pass: p.pts, alone: a.pts, passMakers: p.makers, aloneMakers: a.makers,
        }));
      }
    }
    s = applyBidAction(s, bidders[seat]!.bid(bidView(s, seat, [0, 0], 10)));
  }
}
console.error(`${LEVEL} shard ${SHARD}: ${deals} deals`);
