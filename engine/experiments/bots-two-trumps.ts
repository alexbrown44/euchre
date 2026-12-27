// The bots with Finding 25 (naming on 2 trumps in round two with the Right Bower) against the bots without it.
// On random deals bid by the app's bots, every call in every round is asked of both: calls that differ are
// checked against the guide's written rule (guideChoice), and played out both ways on the same cards.
//
// Usage: node experiments/bots-two-trumps.ts [seconds=60] [shard=0] [level=medium|hard]

import { cardId } from '../src/cards.ts';
import { dealHand, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, startBidding } from '../src/bidding.ts';
import { bidView, finishHand, type Score } from '../src/game.ts';
import { DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { isTrump } from '../src/cards.ts';
import { makeBot } from '../../app/src/game/bots.ts';
import { actionKey, guideChoice, type BankQuestion } from '../../app/src/learn/bidding.ts';

const SECONDS = Number(process.argv[2] ?? 60), SHARD = Number(process.argv[3] ?? 0), LEVEL = (process.argv[4] ?? 'medium') as 'medium' | 'hard';
const now = ruleBot(DEFAULT_PARAMS), before = ruleBot({ ...DEFAULT_PARAMS, finding25: false });
const rng = createRng(27_122_900 + SHARD * 7919), end = Date.now() + SECONDS * 1000;
const out: Record<string, number> = { deals: 0, calls: 0, changed: 0, changedOutsideRound2: 0, changedNotAsGuide: 0, guideNamesOn2: 0, botDisagreesThere: 0, guidePassesOn2: 0, botNamesThere: 0, gain: 0, gainSq: 0, played: 0 };
const kinds: Record<string, number> = {};
for (; Date.now() < end; out.deals!++) {
  const deal = dealHand((out.deals! % 4) as Seat, rng);
  const score: Score = [0, 0];
  let b = startBidding(deal);
  while (b.turn !== null) {
    const seat = b.turn, v = bidView(b, seat, score, 10), a = now.bid(v), was = before.bid(v);
    out.calls!++;
    const dealing = seat === deal.dealer || seat === partnerOf(deal.dealer);
    const guide = () => guideChoice({ id: 'x', level: 'seasoned', dealer: deal.dealer, seat, phase: 'round2', hand: v.hand.map(cardId), upcard: cardId(deal.upcard), history: [], options: [], guide: { type: 'pass' }, samples: 0 } as BankQuestion);
    if (b.phase === 'round2' && dealing && deal.upcard.kind === 'suited') {
      const down = deal.upcard.suit;
      const most = Math.max(...(['S', 'H', 'D', 'C'] as const).filter((s) => s !== down).map((s) => v.hand.filter((c) => isTrump(c, s)).length));
      if (most === 2) {
        const g = guide();
        if (g.type === 'name') { out.guideNamesOn2!++; if (actionKey(g) !== actionKey(a)) out.botDisagreesThere!++; }
        else { out.guidePassesOn2!++; if (a.type === 'name') out.botNamesThere!++; }
      }
    }
    if (actionKey(a) !== actionKey(was)) {
      out.changed!++;
      if (b.phase !== 'round2' || !dealing) out.changedOutsideRound2!++;
      else if (actionKey(guide()) !== actionKey(a)) out.changedNotAsGuide!++;
      const k = `${seat === deal.dealer ? 'dealer' : 'partner'}: ${was.type === 'pass' ? 'pass' : 'another suit'} -> name`;
      kinds[k] = (kinds[k] ?? 0) + 1;
      const net = (act: typeof a) => {
        const h = finishHand(applyBidAction(b, act), [0, 1, 2, 3].map((k2) => makeBot(LEVEL, SHARD * 1e7 + out.deals! * 10 + k2)), score, 10);
        return h.result ? (h.result.team === teamOf(seat) ? 1 : -1) * h.result.points : 0;
      };
      const d = net(a) - net(was);
      out.played!++; out.gain! += d; out.gainSq! += d * d;
    }
    b = applyBidAction(b, a);
  }
}
console.log(JSON.stringify({ level: LEVEL, ...out, kinds }));
