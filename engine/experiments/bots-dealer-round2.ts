// The bot dealer passing on 2 trumps in round two (dealerRound2Rule) against naming by strength, as before.
// On random deals bid by the app's bots at the given score (dealer's team first), every call is asked of both.
// Calls that differ are played out both ways on the same cards; away from 0-0, the rest of the game is played
// too (Regular bots) and the figure is the share of games won.
//
// Usage: node experiments/bots-dealer-round2.ts [seconds=50] [shard=0] [level=medium|hard] [us=0] [them=0]

import { cardId, isTrump } from '../src/cards.ts';
import { dealHand, leftOf, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, startBidding, type BidAction } from '../src/bidding.ts';
import { bidView, finishHand, playGame, type Score } from '../src/game.ts';
import { DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { makeBot } from '../../app/src/game/bots.ts';
import { actionKey, guideChoice, type BankQuestion } from '../../app/src/learn/bidding.ts';

const [SECONDS, SHARD, US, THEM] = [process.argv[2] ?? 50, process.argv[3] ?? 0, process.argv[5] ?? 0, process.argv[6] ?? 0].map(Number) as [number, number, number, number];
const LEVEL = (process.argv[4] ?? 'medium') as 'medium' | 'hard';
const now = ruleBot(DEFAULT_PARAMS), before = ruleBot({ ...DEFAULT_PARAMS, dealerRound2Rule: false });
const rng = createRng(27_123_100 + SHARD * 7919), end = Date.now() + SECONDS * 1000;
const T: Record<string, number> = { deals: 0, calls: 0, changed: 0, notDealerRound2: 0, notAsGuide: 0, dealerOn2: 0, dealerOn2NotAsGuide: 0, toPass: 0, gain: 0, gainSq: 0 };
for (; Date.now() < end; T.deals!++) {
  const dealer = (T.deals! % 4) as Seat, deal = dealHand(dealer, rng);
  const score: Score = teamOf(dealer) === 0 ? [US, THEM] : [THEM, US];
  let b = startBidding(deal);
  while (b.turn !== null) {
    const seat = b.turn, v = bidView(b, seat, score, 10), a = now.bid(v), was = before.bid(v);
    T.calls!++;
    const mine = b.phase === 'round2' && seat === dealer && deal.upcard.kind === 'suited';
    const guide = () => actionKey(guideChoice({ id: 'x', level: 'seasoned', dealer, seat, phase: 'round2', hand: v.hand.map(cardId), upcard: cardId(deal.upcard), history: [], options: [], guide: { type: 'pass' }, samples: 0 } as BankQuestion));
    if (mine && deal.upcard.kind === 'suited') {
      const down = deal.upcard.suit;
      if (Math.max(...(['S', 'H', 'D', 'C'] as const).filter((s) => s !== down).map((s) => v.hand.filter((c) => isTrump(c, s)).length)) <= 2) {
        T.dealerOn2!++; if (actionKey(a) !== guide()) T.dealerOn2NotAsGuide!++;
      }
    }
    if (actionKey(a) !== actionKey(was)) {
      T.changed!++;
      if (!mine) T.notDealerRound2!++; else if (actionKey(a) !== guide()) T.notAsGuide!++;
      if (a.type === 'pass') T.toPass!++;
      const value = (act: BidAction) => {
        const h = finishHand(applyBidAction(b, act), [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 1e7 + T.deals! * 10 + k)), score, 10);
        if (US === 0 && THEM === 0) return h.result ? (h.result.team === teamOf(seat) ? 1 : -1) * h.result.points : 0;
        let s = h.scoreAfter;
        if (s[0] < 10 && s[1] < 10) {
          const g = playGame({ agents: [now, now, now, now], target: 10, rng: createRng(SHARD * 1e7 + T.deals!), firstDealer: leftOf(dealer), startScore: s });
          s = g.hands[g.hands.length - 1]!.scoreAfter;
        }
        return s[teamOf(seat)]! >= 10 ? 1 : 0;
      };
      const d = value(a) - value(was);
      T.gain! += d; T.gainSq! += d * d;
    }
    b = applyBidAction(b, a);
  }
}
console.log(JSON.stringify({ level: LEVEL, at: `${US}-${THEM}`, ...T }));
