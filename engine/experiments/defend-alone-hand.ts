// The coached "defending alone" hand (27 Dec 2026). You deal, everyone passes round one, and West names
// hearts in round two. You're last to speak: drop your partner and defend alone, or keep them?
//
// For each candidate hand: deal the other 19 cards at random, keep deals where the bots (and the bot in
// your seat) pass round one, West names hearts with nobody alone, and Partner and East then pass. Play
// each one out both ways, on the same cards with the same bot seeds. Points are net for your side
// (yours minus theirs).
//
// Usage: node experiments/defend-alone-hand.ts [deals=2000] [level=medium|hard] [shard=0] [hands=A,B,C,D | script | trick3] [show=0] [nolead]
// show: print this many deals where you euchre them alone.

import { cardId, cardLabel, parseCard, sameCard } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import type { Deal } from '../src/deal.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent, type Score } from '../src/game.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const DEALS = Number(process.argv[2] ?? 2000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const WHICH = (process.argv[5] ?? 'A,B,C,D').split(',');
const SHOW = Number(process.argv[6] ?? 0);
const LEADS = process.argv[7] !== 'nolead'; // 'nolead': only alone against with partner
const score: Score = [0, 0];
const cards = (s: string) => s.split(' ').map(parseCard);
const HANDS: Record<string, [string, string]> = {
  A: ['BENNY AH 10H AS KS', '9C'],
  B: ['BENNY JD 9H AS 10S', '9C'],
  C: ['BENNY KH 9H AS QS', '9C'],
  D: ['JH AH 9H AS 10S', '9C'],
  E: ['JH JD 9H AS KS', '9C'],
  F: ['JH AH 10H AS KS', '9C'],
  G: ['JH JD AH AS 10S', '9C'],
  H: ['JH AH 10H 9H AS', '9C'],
  I: ['JH JD 10H 9H AS', '9C'],
  J: ['JH AH 9H AS AD', '9C'],
};
const regular = makeBot('medium', 1);

/** The bidding up to your turn after West names hearts, or null if it goes any other way. */
function westCalls(deal: Deal): BiddingState | null {
  let b = startBidding(deal);
  while (!(b.phase === 'afterCall' && b.turn === 0)) {
    const a = regular.bid(bidView(b, b.turn!, score, 10));
    if (b.phase === 'round2') {
      if (b.turn !== 1 || a.type !== 'name' || a.suit !== 'H' || a.alone) return null;
    } else if (a.type !== 'pass') return null;
    b = applyBidAction(b, a);
  }
  return b;
}

// 'lead': the first time you're on lead, lead this card if you hold it (else play as the bot likes).
const PLANS: Record<string, { bid: BidAction; lead?: string }> = {
  alone: { bid: { type: 'goAlone' } },
  'with partner': { bid: { type: 'pass' } },
  'alone, lead AS': { bid: { type: 'goAlone' }, lead: 'AS' },
  'alone, lead JH': { bid: { type: 'goAlone' }, lead: 'JH' },
  'alone, lead 10S': { bid: { type: 'goAlone' }, lead: '10S' },
};
function planned(bot: Agent, lead?: string): Agent {
  let led = false;
  return {
    name: 'You',
    bid: (v) => bot.bid(v),
    play: (v) => {
      if (lead && !led && v.current.plays.length === 0) {
        led = true;
        const want = v.legal.find((c) => sameCard(c, parseCard(lead)));
        if (want) return want;
      }
      return bot.play(v);
    },
  };
}

/** Plays the given cards in order while it can, then as the bot likes. */
function scripted(bot: Agent, plan: string[]): Agent {
  let i = 0;
  return { name: 'scripted', bid: (v) => bot.bid(v), play: (v) => {
    const want = plan[i++];
    return (want ? v.legal.find((c) => sameCard(c, parseCard(want))) : undefined) ?? bot.play(v);
  } };
}

// Trick 3 of the script: West has led the Benny (East Q♥, you 9♥) and Q♦ (East 9♦, your A♦ wins). What
// should you lead now, and, after the A♠, which trump? The cards nobody has seen are dealt again.
if (WHICH[0] === 'trick3') {
  const mine = cards('JH AH 9H AS AD'), west = cards('BENNY QD'), east = cards('QH 9D'), upcard = parseCard('9C');
  const known = [...mine, ...west, ...east, upcard];
  const unseen = newDeck().filter((c) => !known.some((k) => sameCard(k, c)));
  const rng = createRng(27_122_029 + SHARD * 7919);
  const LEAD3: Record<string, string[]> = { 'AS, then JH': ['AS', 'JH'], 'AS, then AH': ['AS', 'AH'], 'JH, then AS': ['JH', 'AS'], 'JH, then AH': ['JH', 'AH'], 'AH, then AS': ['AH', 'AS'] };
  const wins: Record<string, number> = {}, pts: Record<string, number> = {};
  for (let kept = 0; kept < DEALS;) {
    const r = shuffle(unseen, rng);
    const deal: Deal = { dealer: 0, upcard, hands: [mine, [...west, ...r.slice(0, 3)], r.slice(6, 11), [...east, ...r.slice(3, 6)]], kitty: [upcard, ...r.slice(11, 15)] };
    const b = westCalls(deal);
    if (!b) continue;
    kept++;
    for (const [name, plan] of Object.entries(LEAD3)) {
      const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + kept * 10 + k));
      bots[0] = scripted(bots[0]!, ['9H', 'AD', ...plan]);
      bots[1] = scripted(bots[1]!, ['BENNY', 'QD']);
      bots[3] = scripted(bots[3]!, ['QH', '9D']);
      const h = finishHand(applyBidAction(b, { type: 'goAlone' }), bots, score, 10);
      // Make sure the script really was followed.
      const yours = h.tricks.map((t) => cardId(t.plays.find((x) => x.seat === 0)!.card));
      const want = ['9H', 'AD', plan[0]!];
      if (want.some((c, k) => yours[k] !== c)) throw new Error(`script not followed: ${yours}`);
      if (h.makerTricks < 3) wins[name] = (wins[name] ?? 0) + 1;
      pts[name] = (pts[name] ?? 0) + (h.result!.team === 0 ? 1 : -1) * h.result!.points;
    }
  }
  for (const k of Object.keys(LEAD3)) console.log('TRICK3', LEVEL, DEALS, k, `euchres ${(100 * (wins[k] ?? 0) / DEALS).toFixed(1)}%  points ${(pts[k]! / DEALS).toFixed(3)}`);
  process.exit(0);
}

// The scripted deal: how do the bots bid and play it, over many seeds?
if (WHICH[0] === 'script') {
  const deal: Deal = {
    dealer: 0, upcard: parseCard('9C'),
    hands: [cards('JH AH 9H AS AD'), cards('BENNY KH 10H QD QS'), cards('KD QC KC JD KS'), cards('10S 10C 9D 10D QH')],
    kitty: cards('9C 9S JS JC AC'),
  };
  const b = westCalls(deal);
  console.log('SCRIPT', LEVEL, b ? 'bids as scripted' : 'BIDS DIFFERENTLY');
  const lines = new Map<string, number>();
  for (let k = 0; b && k < DEALS; k++) {
    const h = finishHand(applyBidAction(b, { type: 'goAlone' }), [0, 1, 2, 3].map((s) => makeBot(LEVEL, k * 10 + s)), score, 10);
    const line = h.tricks.map((t) => t.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | ') + ` makers ${h.makerTricks}`;
    lines.set(line, (lines.get(line) ?? 0) + 1);
  }
  for (const [l, n] of [...lines].sort((a, c) => c[1] - a[1]).slice(0, 8)) console.log(String(n).padStart(4), l);
  process.exit(0);
}
for (const id of WHICH) {
  const mine = cards(HANDS[id]![0]), upcard = parseCard(HANDS[id]![1]);
  const unseen = newDeck().filter((c) => !mine.some((m) => sameCard(m, c)) && !sameCard(c, upcard));
  const rng = createRng(27_122_028 + SHARD * 7919 + id.charCodeAt(0) * 131);
  const out: Record<string, { n: number; sum: number; diff: number; sq: number; euchres: number; march: number }> = {};
  for (const k of Object.keys(PLANS)) out[k] = { n: 0, sum: 0, diff: 0, sq: 0, euchres: 0, march: 0 };
  const round1 = applyBidAction(applyBidAction(applyBidAction(startBidding({ dealer: 0, upcard, hands: [mine, unseen.slice(0, 5), unseen.slice(5, 10), unseen.slice(10, 15)], kitty: [upcard, ...unseen.slice(15)] }), { type: 'pass' }), { type: 'pass' }), { type: 'pass' });
  const own = regular.bid(bidView(round1, 0, score, 10));
  if (own.type !== 'pass') { console.log(`${id}: the bot in your seat picks up in round one`); continue; }
  let tried = 0, shown = 0;
  for (let kept = 0; kept < DEALS;) {
    tried++;
    const r = shuffle(unseen, rng);
    const deal: Deal = { dealer: 0, upcard, hands: [mine, r.slice(0, 5), r.slice(5, 10), r.slice(10, 15)], kitty: [upcard, ...r.slice(15, 19)] };
    const b = westCalls(deal);
    if (!b) continue;
    kept++;
    let base = 0;
    for (const [name, { bid, lead }] of Object.entries(PLANS)) {
      if (lead && !LEADS) continue;
      const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + kept * 10 + k));
      bots[0] = planned(bots[0]!, lead);
      const h = finishHand(applyBidAction(b, bid), bots, score, 10);
      const pts = h.result ? (h.result.team === 0 ? h.result.points : -h.result.points) : 0;
      if (name === 'alone') base = pts;
      const o = out[name]!;
      o.n++; o.sum += pts; o.diff += base - pts; o.sq += (base - pts) ** 2;
      if (h.makerTricks < 3) o.euchres++;
      if (h.makerTricks === 5) o.march++;
      if (name === 'alone' && h.makerTricks < 3 && shown < SHOW) {
        shown++;
        console.log(`# ${id}`, deal.hands.map((x) => x.map(cardLabel).join(' ')).join(' / '));
        console.log('#   ' + h.tricks.map((t) => t.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | '), 'makers', h.makerTricks);
      }
    }
  }
  console.log(JSON.stringify({ level: LEVEL, id, tried, out }));
}
