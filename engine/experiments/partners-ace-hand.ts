// The coached hand on defending with your partner (27 Dec 2026). West deals and picks up the 10♥ after
// three passes. Your partner leads the A♣, East follows, and you have no clubs: trump it, or leave it?
//
// For each candidate hand: deal the other cards at random, keep deals where the bots bid that way, your
// partner (a bot) leads the A♣ and East follows suit. Play each one out every way, on the same cards with
// the same bot seeds. Points are net for your side. "West trumps" is how often West then trumps the Ace.
//
// Usage: node experiments/partners-ace-hand.ts [deals=2000] [level=medium|hard] [shard=0] [hands=A,B,C,D | find | script | trick3] [show=0]
// show: print this many deals where leaving it alone euchres them.

import { cardId, cardLabel, isTrump, parseCard, sameCard } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import type { Deal } from '../src/deal.ts';
import { applyBidAction, startBidding, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent, type Score } from '../src/game.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const DEALS = Number(process.argv[2] ?? 2000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const WHICH = (process.argv[5] ?? 'A,B,C,D').split(',');
const SHOW = Number(process.argv[6] ?? 0);
const score: Score = [0, 0];
const cards = (s: string) => s.split(' ').map(parseCard);
const HANDS: Record<string, string> = {
  A: 'AH 9H KS 10S 10D',
  B: 'JH 9H KS 10S 10D',
  C: 'QH 9H AS 10S 10D',
  D: 'JH 9H AS 10S 10D',
};
const mine0 = () => cards(HANDS.D!);
const upcard = parseCard('10H'), ace = parseCard('AC');
const regular = makeBot('medium', 1);

/** Three passes, then West picks up with their partner; or null if it goes any other way. */
function westPicksUp(deal: Deal): BiddingState | null {
  let b = startBidding(deal);
  while (b.phase === 'round1') {
    const a = regular.bid(bidView(b, b.turn!, score, 10));
    if (b.turn === 1 ? a.type !== 'orderUp' || a.alone : a.type !== 'pass') return null;
    b = applyBidAction(b, a);
  }
  return b;
}

/** Plays `first` as its first card, then as the bot likes. */
function firstCard(bot: Agent, first: string): Agent {
  let done = false;
  return { name: 'You', bid: (v) => bot.bid(v), play: (v) => {
    if (!done) { done = true; const c = v.legal.find((x) => sameCard(x, parseCard(first))); if (c) return c; }
    return bot.play(v);
  } };
}

/**
 * 'find': look for a deal to teach with (hand D). Everyone follows to the A♣; your partner leads another
 * club, East is winning it, and you trump in. Each one is then played by League bots over 8 seeds,
 * leaving the Ace alone and trumping it, to find deals where leaving it is what euchres them.
 */
if (WHICH[0] === 'find') {
  const mine = cards(HANDS.D!);
  const unseen = newDeck().filter((c) => !mine.some((m) => sameCard(m, c)) && !sameCard(c, upcard) && !sameCard(c, ace));
  const rng = createRng(27_122_031 + SHARD * 7919);
  for (let found = 0; found < DEALS;) {
    const r = shuffle(unseen, rng);
    const deal: Deal = { dealer: 1, upcard, hands: [mine, r.slice(0, 5), [ace, ...r.slice(5, 9)], r.slice(9, 14)], kitty: [upcard, ...r.slice(14, 18)] };
    const clubs = [1, 2, 3].map((k) => deal.hands[k]!.filter((c) => c.kind === 'suited' && c.suit === 'C').length);
    if (clubs[0]! < 2 || clubs[1]! < 2 || clubs[2]! < 2) continue;
    const b = westPicksUp(deal);
    if (!b) continue;
    const run = (first: string, seed: number, level: 'medium' | 'hard') => {
      const bots = [0, 1, 2, 3].map((k) => makeBot(level, seed * 10 + k));
      bots[0] = firstCard(bots[0]!, first);
      return finishHand(b, bots, score, 10);
    };
    const m = run('10D', 1, 'medium');
    const t2 = m.tricks[1]!;
    if (m.makerTricks > 2 || m.tricks[0]!.winner !== 2 || t2.winner !== 0 || cardId(t2.plays[2]!.card) !== '9H') continue;
    found++;
    const lines = new Map<string, number>();
    let leave = 0, trump = 0;
    for (let k = 1; k <= 8; k++) {
      const h = run('10D', k, 'hard');
      if (h.makerTricks < 3) leave++;
      if (run('9H', k, 'hard').makerTricks < 3) trump++;
      const l = h.tricks.map((x) => x.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | ') + ` makers ${h.makerTricks}`;
      lines.set(l, (lines.get(l) ?? 0) + 1);
    }
    console.log(`FOUND ${leave - trump} leave ${leave}/8 trump ${trump}/8`, deal.hands.map((x) => x.map(cardLabel).join(' ')).join(' / '), 'discard', JSON.stringify(m.bidding.at(-1)!.action), '\n   ' + [...lines].sort((a, c) => c[1] - a[1]).slice(0, 3).map(([l, n]) => `${n}x ${l}`).join('\n   '));
  }
  process.exit(0);
}

/** Plays the given cards in order while it can, then as the bot likes. */
function scripted(bot: Agent, plan: string[]): Agent {
  let i = 0;
  return { name: 'scripted', bid: (v) => bot.bid(v), play: (v) => {
    const want = plan[i++];
    return (want ? v.legal.find((c) => sameCard(c, parseCard(want))) : undefined) ?? bot.play(v);
  } };
}

// 'script': the deal chosen for the lesson. How do the bots play it, leaving the Ace alone and trumping it?
if (WHICH[0] === 'script') {
  const deal: Deal = {
    dealer: 1, upcard,
    hands: [mine0(), cards('AH JD KC 10C 9S'), cards('AC 9C KS JS QH'), cards('QC JC AD QD QS')],
    kitty: cards('10H BENNY KH KD 9D'),
  };
  if (new Set([...deal.hands.flat(), ...deal.kitty].map(cardId)).size !== 25) throw new Error('not a full pack');
  const b = westPicksUp(deal);
  console.log('SCRIPT', LEVEL, b ? 'bids as scripted' : 'BIDS DIFFERENTLY');
  for (const first of ['10D', '10S', '9H', 'JH']) {
    if (!b) break;
    let euchres = 0, n = 0;
    const lines = new Map<string, number>();
    for (let k = 0; k < DEALS; k++) {
      const bots = [0, 1, 2, 3].map((x) => makeBot(LEVEL, k * 10 + x));
      bots[0] = firstCard(bots[0]!, first);
      bots[2] = scripted(bots[2]!, ['AC']);
      const h = finishHand(b, bots, score, 10);
      n++; if (h.makerTricks < 3) euchres++;
      const l = h.tricks.map((x) => x.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | ') + ` makers ${h.makerTricks}`;
      lines.set(l, (lines.get(l) ?? 0) + 1);
    }
    console.log(`SCRIPT ${LEVEL} first ${first}: euchres ${euchres}/${n}\n   ` + [...lines].sort((a, c) => c[1] - a[1]).slice(0, 2).map(([l, x]) => `${x}x ${l}`).join('\n   '));
  }
  process.exit(0);
}

// 'trick3': your partner's A♣ held, then you trumped a second club. What now? Unseen cards dealt again.
if (WHICH[0] === 'trick3') {
  const mine = mine0(), west = cards('10C KC'), partner = cards('AC 9C'), east = cards('JC QC');
  const known = [...mine, ...west, ...partner, ...east, upcard];
  const unseen = newDeck().filter((c) => !known.some((k) => sameCard(k, c)));
  const rng = createRng(27_122_032 + SHARD * 7919);
  const res: Record<string, number> = { AS: 0, '10S': 0, JH: 0 };
  for (let kept = 0; kept < DEALS;) {
    const r = shuffle(unseen, rng);
    const deal: Deal = { dealer: 1, upcard, hands: [mine, [...west, ...r.slice(0, 3)], [...partner, ...r.slice(3, 6)], [...east, ...r.slice(6, 9)]], kitty: [upcard, ...r.slice(9, 13)] };
    const b = westPicksUp(deal);
    if (!b || !west.every((w) => b.hands[1]!.some((c) => sameCard(c, w)))) continue;
    const d = finishHand(b, [0, 1, 2, 3].map((k) => makeBot('medium', k)), score, 10).bidding.at(-1)!.action;
    if (d.type === 'discard' && west.some((w) => sameCard(w, d.card))) continue; // West kept both clubs
    kept++;
    for (const lead of Object.keys(res)) {
      const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + kept * 10 + k));
      bots[0] = scripted(bots[0]!, ['10D', '9H', lead]);
      bots[1] = scripted(bots[1]!, ['10C', 'KC']);
      bots[2] = scripted(bots[2]!, ['AC', '9C']);
      bots[3] = scripted(bots[3]!, ['JC', 'QC']);
      const h = finishHand(b, bots, score, 10);
      const yours = h.tricks.slice(0, 3).map((t) => cardId(t.plays.find((x) => x.seat === 0)!.card));
      if (yours.join() !== `10D,9H,${lead}`) throw new Error(`script not followed: ${yours}`);
      if (h.makerTricks < 3) res[lead]!++;
    }
  }
  for (const [k, n] of Object.entries(res)) console.log(`TRICK3 ${LEVEL} ${DEALS} lead ${k}: euchres ${(100 * n / DEALS).toFixed(1)}%`);
  process.exit(0);
}

for (const id of WHICH) {
  const mine = cards(HANDS[id]!);
  const unseen = newDeck().filter((c) => !mine.some((m) => sameCard(m, c)) && !sameCard(c, upcard) && !sameCard(c, ace));
  const rng = createRng(27_122_030 + SHARD * 7919 + id.charCodeAt(0) * 131);
  const out: Record<string, { n: number; sum: number; diff: number; sq: number; euchres: number; west: number }> = {};
  const plays = [mine[4]!, mine[3]!, mine[1]!, mine[0]!]; // throw 10♦, throw low spade, trump low, trump high
  for (const c of plays) out[cardLabel(c)] = { n: 0, sum: 0, diff: 0, sq: 0, euchres: 0, west: 0 };
  let shown = 0;
  for (let kept = 0, tried = 0; kept < DEALS;) {
    tried++;
    const r = shuffle(unseen, rng);
    const deal: Deal = { dealer: 1, upcard, hands: [mine, r.slice(0, 5), [ace, ...r.slice(5, 9)], r.slice(9, 14)], kitty: [upcard, ...r.slice(14, 18)] };
    const b = westPicksUp(deal);
    if (!b) continue;
    const go = (c: string) => {
      const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, SHARD * 10_000_000 + tried * 10 + k));
      bots[0] = firstCard(bots[0]!, c);
      return finishHand(b, bots, score, 10);
    };
    let base = 0;
    for (const [i, c] of plays.entries()) {
      const h = go(cardId(c));
      const t = h.tricks[0]!;
      if (i === 0) {
        const e = t.plays[1]!.card;
        if (!sameCard(t.plays[0]!.card, ace) || e.kind !== 'suited' || e.suit !== 'C') break;
        kept++;
      }
      const pts = h.result!.team === 0 ? h.result!.points : -h.result!.points;
      if (i === 0) base = pts;
      const o = out[cardLabel(c)]!;
      o.n++; o.sum += pts; o.diff += base - pts; o.sq += (base - pts) ** 2;
      if (h.makerTricks < 3) o.euchres++;
      if (isTrump(t.plays[3]!.card, 'H')) o.west++;
      if (i === 0 && h.makerTricks < 3 && shown < SHOW) {
        shown++;
        console.log(`# ${id}`, deal.hands.map((x) => x.map(cardLabel).join(' ')).join(' / '), '  West', JSON.stringify(h.bidding.at(-1)!.action));
        console.log('#   ' + h.tricks.map((x) => x.plays.map((p) => `${'YWPE'[p.seat]}:${cardLabel(p.card)}`).join(' ')).join(' | '), 'makers', h.makerTricks);
      }
    }
  }
  console.log(JSON.stringify({ level: LEVEL, id, out }));
}
