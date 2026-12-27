// The coached loner hand for Learn (27 Dec 2026). You deal, hold the Benny, J♠, A♥, K♥ and 9♦, and
// the A♠ is turned up. Everyone passes to you. The coach says: pick it up alone, throw the 9♦, trump
// in cheaply, draw trumps, then cash the hearts. Is each step right for this exact hand?
//
// First it checks what Regular bots do with the scripted deal. Then it deals the other 19 cards at
// random, keeps deals where the bots all pass to you, and plays each one out every way, on the same
// cards with the same bot seeds. Points are for your side (raw).
//
// Usage: node experiments/loner-hand.ts [deals=20000] [level=medium|hard] [shard=0]

import { cardId, cardLabel, isTrump, parseCard, sameCard, type Card } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import type { Deal } from '../src/deal.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent, type Score } from '../src/game.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const DEALS = Number(process.argv[2] ?? 20_000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const score: Score = [0, 0];
const cards = (s: string) => s.split(' ').map(parseCard);
const mine = cards('BENNY JS AH KH 9D'), upcard = parseCard('AS');
const regular = makeBot('medium', 1);

/** The bidding up to your turn, or null if somebody calls first. */
function toYou(deal: Deal): BiddingState | null {
  let b = startBidding(deal);
  while (b.turn !== 0) {
    const a = regular.bid(bidView(b, b.turn!, score, 10));
    if (a.type !== 'pass') return null;
    b = applyBidAction(b, a);
  }
  return b;
}

if (SHARD === 0) {
  const deal: Deal = {
    dealer: 0, upcard, hands: [mine, cards('AD QD KS 9S 10H'), cards('QS KC 10C JD 9H'), cards('JC KD 10D QH QC')],
    kitty: [upcard, ...cards('10S AC 9C JH')],
  };
  const ids = [...deal.hands.flat(), ...deal.kitty].map(cardId);
  if (new Set(ids).size !== 25) throw new Error('not a full pack');
  const b = toYou(deal);
  if (!b) console.log('SCRIPT: somebody calls before you');
  for (const level of ['medium', 'hard'] as const) {
    if (!b) break;
    const h = finishHand(b, [0, 1, 2, 3].map((k) => makeBot(level, k + 1)), score, 10);
    console.log(`SCRIPT, ${level}: you ${JSON.stringify(h.bidding.filter((e) => e.seat === 0).map((e) => e.action))}`);
    console.log('  ' + h.tricks.map((t) => t.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | '), `makers ${h.makerTricks}`, h.result);
  }
}

type Plan = { bid: BidAction; discard?: string; lead?: 'trump' | 'AH' };
const up = (alone: boolean): BidAction => ({ type: 'orderUp', alone });
const PLANS: Record<string, Plan> = {
  'alone, throw 9D, draw': { bid: up(true), discard: '9D', lead: 'trump' },
  'with partner, throw 9D': { bid: up(false), discard: '9D' },
  pass: { bid: { type: 'pass' } },
  'alone, throw KH, draw': { bid: up(true), discard: 'KH', lead: 'trump' },
  'alone, throw 9D, lead AH first': { bid: up(true), discard: '9D', lead: 'AH' },
};
/** A bot that follows the plan's discard and first lead, and otherwise plays as it likes. */
function planned(bot: Agent, plan: Plan): Agent {
  let led = false;
  return {
    name: 'You',
    bid: (v) => (v.phase === 'discard' && plan.discard ? { type: 'discard', card: parseCard(plan.discard) } : bot.bid(v)),
    play: (v) => {
      if (plan.lead && !led && v.current.plays.length === 0) {
        led = true;
        const want = plan.lead === 'AH' ? v.legal.find((c) => sameCard(c, parseCard('AH')))
          : ['BENNY', 'JS', 'AS'].map((s) => v.legal.find((c: Card) => isTrump(c, 'S') && sameCard(c, parseCard(s)))).find(Boolean);
        if (want) return want;
      }
      return bot.play(v);
    },
  };
}

const unseen = newDeck().filter((c) => !mine.some((m) => sameCard(m, c)) && !sameCard(c, upcard));
const rng = createRng(27_122_026 + SHARD * 7919);
const out: Record<string, { n: number; sum: number; diff: number; sq: number; five: number; euchred: number }> = {};
for (const k of Object.keys(PLANS)) out[k] = { n: 0, sum: 0, diff: 0, sq: 0, five: 0, euchred: 0 };
let tried = 0;
for (let kept = 0; kept < DEALS;) {
  tried++;
  const r = shuffle(unseen, rng);
  const deal: Deal = { dealer: 0, upcard, hands: [mine, r.slice(0, 5), r.slice(5, 10), r.slice(10, 15)], kitty: [upcard, ...r.slice(15, 19)] };
  const b = toYou(deal);
  if (!b) continue;
  kept++;
  let base = 0;
  for (const [name, plan] of Object.entries(PLANS)) {
    const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + kept * 10 + k));
    bots[0] = planned(bots[0]!, plan);
    const h = finishHand(applyBidAction(b, plan.bid), bots, score, 10);
    const pts = h.result ? (h.result.team === 0 ? h.result.points : -h.result.points) : 0;
    if (name.startsWith('alone, throw 9D, draw')) base = pts;
    const o = out[name]!;
    o.n++; o.sum += pts; o.diff += base - pts; o.sq += (base - pts) ** 2;
    if (h.contract?.makerTeam === 0) { if (h.makerTricks === 5) o.five++; if (h.makerTricks < 3) o.euchred++; }
  }
}
console.log(JSON.stringify({ level: LEVEL, deals: DEALS, tried, out }));
