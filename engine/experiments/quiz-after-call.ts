// Quiz questions for "Would you call?" on going alone AFTER trumps are made: defending alone,
// taking over your partner's loner or lone defence, the dealer taking over Up and Down, and the
// maker's partner dropping the player who called.
//
// Method, as in quiz-bank.ts: league bots bid a random deal until the chosen kind of after-call
// turn comes up. The hidden cards are then redealt many times, keeping only redeals where the
// earlier players would have made the same calls, and both choices (pass, go alone) are played
// out from each redeal with Monte Carlo card play. Score 0-0, game to 10.
//
// Usage:
//   node experiments/quiz-after-call.ts run <situation> [spots=12] [first=0] [samples=160] [worlds=16]
//     situation: defend | defend-loner | takeover-loner | takeover-defence | updown | answer | partner
//   node experiments/quiz-after-call.ts combine results/quiz-after-*.json

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cardId, parseCard, type Card, type Suit } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import { dealHand, partnerOf, teamOf, type Deal, type Seat } from '../src/deal.ts';
import { createRng, shuffle, type Rng } from '../src/rng.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState, type BidEvent } from '../src/bidding.ts';
import { bidView, finishHand, type Agent } from '../src/game.ts';
import { DEFAULT_PARAMS, LEAGUE_RULE_PARAMS, partnerShouldGoAlone, ruleBot } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';
import { bestAfterPickup, features } from '../src/bots/evaluate.ts';

const SCORE = [0, 0] as const;
const TARGET = 10;

type Situation = 'defend' | 'defend-loner' | 'takeover-loner' | 'takeover-defence' | 'updown' | 'answer' | 'partner';

function situationOf(s: BiddingState, seat: Seat): Situation {
  const onMakers = teamOf(seat) === teamOf(s.maker!);
  if (onMakers) {
    if (s.makerLoner === partnerOf(seat)) {
      const upAndDown = seat === s.deal.dealer && s.maker === partnerOf(s.deal.dealer) && s.dealerPicksUp;
      return upAndDown ? 'updown' : 'takeover-loner';
    }
    return s.loneDefender !== null ? 'answer' : 'partner';
  }
  if (s.loneDefender === partnerOf(seat)) return 'takeover-defence';
  return s.makerLoner !== null ? 'defend-loner' : 'defend';
}

/** The hand the player would play with: the dealer who picks up the upcard is judged after picking up. */
function playingHand(s: BiddingState, seat: Seat): Card[] {
  const hand = s.deal.hands[seat]!;
  return seat === s.deal.dealer && s.dealerPicksUp && s.deal.upcard.kind === 'suited' ? bestAfterPickup(hand, s.deal.upcard, s.trump!) : [...hand];
}

/** The strategy guide's rule of thumb (the one-page card, "After the call"). */
function guideSays(sit: Situation, hand: readonly Card[], trump: Suit): BidAction {
  const f = features(hand, trump);
  const alone =
    sit === 'defend' || sit === 'defend-loner' // Finding 23
      ? (f.trumps >= 4 && f.topTrumps >= 1) || (f.trumps === 3 && (f.topTrumps >= 2 || (sit === 'defend' && f.topTrumps === 1 && f.offAces >= 1)))
    : sit === 'updown' ? f.trumps >= 4
    : sit === 'partner' ? partnerShouldGoAlone(hand, trump)
    : false; // don't take over a loner or a lone defence, and don't answer a lone defender
  return alone ? { type: 'goAlone' } : { type: 'pass' };
}

/** Skip most hands with nothing to think about. */
function interesting(sit: Situation, hand: readonly Card[], trump: Suit, rng: Rng): boolean {
  const f = features(hand, trump);
  if (sit === 'defend' || sit === 'defend-loner') return f.trumps >= 3 || (f.trumps === 2 && rng() < 0.25);
  if (sit === 'partner') return f.trumps >= 3;
  return f.trumps >= 3 || (f.trumps === 2 && f.topTrumps >= 1); // taking over: only hands that tempt
}

function redeal(real: Deal, seat: Seat, rng: Rng): Deal {
  const known = new Set([...real.hands[seat]!, real.upcard].map(cardId));
  const rest = shuffle(newDeck().filter((c) => !known.has(cardId(c))), rng);
  const hands: Card[][] = [[], [], [], []];
  hands[seat] = [...real.hands[seat]!];
  let k = 0;
  for (const s of [0, 1, 2, 3] as Seat[]) if (s !== seat) hands[s] = rest.slice(k, (k += 5));
  return { dealer: real.dealer, hands, upcard: real.upcard, kitty: [real.upcard, ...rest.slice(k, k + 4)] };
}

const key = (a: BidAction) => JSON.stringify(a);

function replay(deal: Deal, history: readonly BidEvent[], bidder: Agent): BiddingState | null {
  let b = startBidding(deal);
  for (const ev of history) {
    const a = bidder.bid(bidView(b, ev.seat, SCORE, TARGET));
    if (key(a) !== key(ev.action)) return null;
    b = applyBidAction(b, a);
  }
  return b;
}

function run(want: Situation, spots: number, first: number, samples: number, worlds: number): void {
  const out: unknown[] = [];
  const rng = createRng(47_000_000 + first * 7 + want.length);
  const bidder = ruleBot(LEAGUE_RULE_PARAMS);
  let seed = first * 100_000;
  const agentsFor = (seat: Seat): Agent[] =>
    ([0, 1, 2, 3] as Seat[]).map((s) => monteCarloBot({ worlds, params: s === seat ? DEFAULT_PARAMS : LEAGUE_RULE_PARAMS, seed: seed++ }));

  let made = 0;
  for (let attempt = 0; made < spots && attempt < 2_000_000; attempt++) {
    const dealer = Math.floor(rng() * 4) as Seat;
    const deal = dealHand(dealer, rng);
    if (deal.upcard.kind !== 'suited') continue;
    let b = startBidding(deal);
    let found = false;
    while (b.turn !== null && b.phase !== 'discard') {
      if (b.phase === 'afterCall' && situationOf(b, b.turn) === want) { found = true; break; }
      b = applyBidAction(b, bidder.bid(bidView(b, b.turn, SCORE, TARGET)));
    }
    if (!found) continue;
    const seat = b.turn!;
    const trump = b.trump!;
    const hand = playingHand(b, seat);
    if (!interesting(want, hand, trump, rng)) continue;

    const options: BidAction[] = [{ type: 'pass' }, { type: 'goAlone' }];
    const team = teamOf(seat);
    const per: number[][] = [[], []];
    let n = 0;
    for (let tries = 0; n < samples && tries < samples * 60; tries++) {
      const world = replay(redeal(deal, seat, rng), b.history, bidder);
      if (!world) continue;
      n++;
      options.forEach((a, i) => {
        const h = finishHand(applyBidAction(world, a), agentsFor(seat), SCORE, TARGET);
        per[i]!.push(!h.result ? 0 : h.result.team === team ? h.result.points : -h.result.points);
      });
    }
    if (n < samples / 2) continue;
    const means = per.map((xs) => xs.reduce((x, y) => x + y, 0) / n);
    const best = means[1]! > means[0]! ? 1 : 0;
    const margin = (i: number) => {
      if (i === best) return 0;
      const d = per[i]!.map((v, k) => v - per[best]![k]!);
      const m = d.reduce((x, y) => x + y, 0) / n;
      const v = d.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, n - 1);
      return 2 * Math.sqrt(v / n);
    };
    out.push({
      id: `ac-${want}-${first}-${made}`,
      situation: want,
      dealer,
      seat,
      phase: 'afterCall',
      trump,
      hand: deal.hands[seat]!.map(cardId),
      upcard: cardId(deal.upcard),
      history: b.history.map((e) => ({ seat: e.seat, phase: e.phase, action: e.action })),
      options: options.map((action, i) => ({ action, mean: Number(means[i]!.toFixed(3)), margin: Number(margin(i).toFixed(3)) })),
      guide: guideSays(want, hand, trump),
      samples: n,
    });
    made++;
    mkdirSync('results', { recursive: true });
    writeFileSync(`results/quiz-after-${want}-${first}.json`, JSON.stringify(out));
    process.stdout.write(`${want} spot ${made}/${spots} (${n} redeals): pass ${means[0]!.toFixed(2)} alone ${means[1]!.toFixed(2)}\n`);
  }
  console.log(`${want}: ${made} spots`);
}

/** Whether going alone would tempt anyone: 3+ trumps, or 2 with a top trump (judged after any pickup). */
function tempting(q: { hand: string[]; upcard: string; trump: Suit; seat: Seat; dealer: Seat; history: { action: BidAction }[] }): boolean {
  let hand = q.hand.map(parseCard);
  if (q.seat === q.dealer && q.history.some((h) => h.action.type === 'orderUp')) hand = bestAfterPickup(hand, parseCard(q.upcard), q.trump);
  const f = features(hand, q.trump);
  return f.trumps >= 3 || (f.trumps === 2 && f.topTrumps >= 1);
}

/**
 * Starter: the measured best is clear-cut and agrees with the guide. Seasoned: other clear spots.
 * Hands where going alone wouldn't tempt anyone are left out: the answer would be obvious.
 */
function combine(files: string[]): void {
  type Q = Parameters<typeof tempting>[0] & { id: string; situation: Situation; options: { mean: number; margin: number }[]; guide: BidAction; level?: string };
  const all = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Q[]);
  const kept: Q[] = [];
  for (const q of all) {
    if (!tempting(q)) continue;
    const [p, a] = q.options as [{ mean: number; margin: number }, { mean: number; margin: number }];
    const gap = Math.abs(a.mean - p.mean);
    const m = Math.max(p.margin, a.margin);
    if (gap <= Math.max(0.05, m)) continue; // too close: either answer would be right
    const bestAlone = a.mean > p.mean;
    const agrees = (q.guide.type === 'goAlone') === bestAlone;
    q.level = agrees && gap >= 0.4 ? 'beginner' : 'seasoned';
    kept.push(q);
  }
  const OUT = '../app/src/learn/data/after-call-bank.json';
  writeFileSync(OUT, JSON.stringify(kept, null, 1) + '\n');
  const count = (lvl: string) => kept.filter((q) => q.level === lvl).reduce<Record<string, number>>((o, q) => ((o[q.situation] = (o[q.situation] ?? 0) + 1), o), {});
  console.log(`${kept.length} of ${all.length} kept. Starter:`, count('beginner'), 'Seasoned:', count('seasoned'));
}

if (process.argv[2] === 'combine') combine(process.argv.slice(3));
else run(process.argv[3] as Situation, Number(process.argv[4] ?? 12), Number(process.argv[5] ?? 0), Number(process.argv[6] ?? 160), Number(process.argv[7] ?? 16));
