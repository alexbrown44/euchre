// A coached loner for a player who isn't the dealer (27 Dec 2026), to go beside loner-hand.ts. You're
// on the dealer's left; everyone passes round one, and you speak first in round two. Name hearts alone?
//
// For each candidate hand: deal the other 19 cards at random, keep deals where the other three bots
// pass round one, and play each one out every way, on the same cards with the same bot seeds.
// Points are for your side (raw). Shard 0 also shows how the bots bid and play the scripted deal.
//
// Usage: node experiments/loner-hand-nondealer.ts [deals=10000] [level=medium|hard] [shard=0] [hands=A,B,C,D]

import { cardId, cardLabel, isTrump, parseCard, sameCard, trumpRank } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import type { Deal } from '../src/deal.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent, type Score } from '../src/game.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const DEALS = Number(process.argv[2] ?? 10_000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const WHICH = (process.argv[5] ?? 'A,B,C,D').split(',');
const score: Score = [0, 0];
const cards = (s: string) => s.split(' ').map(parseCard);
const HANDS: Record<string, [string, string]> = {
  A: ['BENNY JH QH 9H AS', 'QC'],
  B: ['BENNY JH QH 9H AS', '10D'],
  C: ['BENNY JH AH 9H AS', 'QC'],
  D: ['JH JD AH 9H AS', 'QC'],
};
const regular = makeBot('medium', 1);

/** Round one passed out (you pass too), or null if another bot calls. */
function toRoundTwo(deal: Deal): BiddingState | null {
  let b = applyBidAction(startBidding(deal), { type: 'pass' });
  while (b.turn !== 0) {
    const a = regular.bid(bidView(b, b.turn!, score, 10));
    if (a.type !== 'pass') return null;
    b = applyBidAction(b, a);
  }
  return b;
}

if (SHARD === 0) {
  const deal: Deal = {
    dealer: 3, upcard: parseCard('QC'),
    hands: [cards('BENNY JH QH 9H AS'), cards('KH 10H KS 9D JC'), cards('KD AC 10S 9C QS'), cards('JD AH KC QD 9S')],
    kitty: cards('QC 10C AD JS 10D'),
  };
  if (new Set([...deal.hands.flat(), ...deal.kitty].map(cardId)).size !== 25) throw new Error('not a full pack');
  console.log('SCRIPT: you in round one:', JSON.stringify(regular.bid(bidView(startBidding(deal), 0, score, 10))));
  const b = toRoundTwo(deal);
  if (!b) console.log('SCRIPT: somebody calls in round one');
  for (const level of ['medium', 'hard'] as const) {
    if (!b) break;
    const h = finishHand(b, [0, 1, 2, 3].map((k) => makeBot(level, k + 1)), score, 10);
    console.log(`SCRIPT, ${level}:`, JSON.stringify(h.bidding.slice(4)));
    console.log('SCRIPT  ' + h.tricks.map((t) => t.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | '), JSON.stringify(h.result));
  }
}

type Plan = { bid: BidAction; lead?: 'trump' | 'AS' };
const hearts = (alone: boolean): BidAction => ({ type: 'name', suit: 'H', alone });
const PLANS: Record<string, Plan> = {
  'alone, draw': { bid: hearts(true), lead: 'trump' },
  'with partner': { bid: hearts(false) },
  pass: { bid: { type: 'pass' } },
  'alone, lead AS first': { bid: hearts(true), lead: 'AS' },
};
/** A bot that follows the plan's first lead, and otherwise plays as it likes. */
function planned(bot: Agent, plan: Plan): Agent {
  let led = false;
  return {
    name: 'You',
    bid: (v) => bot.bid(v),
    play: (v) => {
      if (plan.lead && !led && v.current.plays.length === 0) {
        led = true;
        const want = plan.lead === 'AS' ? v.legal.find((c) => sameCard(c, parseCard('AS')))
          : v.legal.filter((c) => isTrump(c, 'H')).sort((a, b) => trumpRank(b, 'H') - trumpRank(a, 'H'))[0];
        if (want) return want;
      }
      return bot.play(v);
    },
  };
}

for (const id of WHICH) {
  const mine = cards(HANDS[id]![0]), upcard = parseCard(HANDS[id]![1]);
  const unseen = newDeck().filter((c) => !mine.some((m) => sameCard(m, c)) && !sameCard(c, upcard));
  const rng = createRng(27_122_027 + SHARD * 7919 + id.charCodeAt(0) * 131);
  const out: Record<string, { n: number; sum: number; diff: number; sq: number; five: number; euchred: number }> = {};
  for (const k of Object.keys(PLANS)) out[k] = { n: 0, sum: 0, diff: 0, sq: 0, five: 0, euchred: 0 };
  for (let kept = 0; kept < DEALS;) {
    const r = shuffle(unseen, rng);
    const b = toRoundTwo({ dealer: 3, upcard, hands: [mine, r.slice(0, 5), r.slice(5, 10), r.slice(10, 15)], kitty: [upcard, ...r.slice(15, 19)] });
    if (!b) continue;
    kept++;
    let base = 0;
    for (const [name, plan] of Object.entries(PLANS)) {
      const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + kept * 10 + k));
      bots[0] = planned(bots[0]!, plan);
      const h = finishHand(applyBidAction(b, plan.bid), bots, score, 10);
      const pts = h.result ? (h.result.team === 0 ? h.result.points : -h.result.points) : 0;
      if (name === 'alone, draw') base = pts;
      const o = out[name]!;
      o.n++; o.sum += pts; o.diff += base - pts; o.sq += (base - pts) ** 2;
      if (h.contract?.makerTeam === 0) { if (h.makerTricks === 5) o.five++; if (h.makerTricks < 3) o.euchred++; }
    }
  }
  console.log(JSON.stringify({ level: LEVEL, id, out }));
}
