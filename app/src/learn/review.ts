// Hand review: after a hand, each of your calls and cards, what every choice you had was worth,
// and which ones cost you points.
//
// Each decision is checked from what you knew at the time. The cards you couldn't see are dealt
// many ways, keeping only deals where the other players would have made the calls they did (and,
// for cards, that fit who has run out of which suit), and the hand is played out after each
// choice by the rule bots, which are quick enough to
// run in the browser. The quizzes use the slower, stronger Monte Carlo players, so a review is a
// good guide rather than the last word.

import { cardId, cardLabel, type Card } from '../../../engine/src/cards.ts';
import { newDeck } from '../../../engine/src/deck.ts';
import type { Seat } from '../../../engine/src/deal.ts';
import { teamOf } from '../../../engine/src/deal.ts';
import { applyBidAction, contractOf, legalBidActions, startBidding, type BidAction, type BiddingState } from '../../../engine/src/bidding.ts';
import { bidView, playView, type Agent, type Score } from '../../../engine/src/game.ts';
import { applyPlay, legalPlays, makerTricks, startPlay, type PlayState } from '../../../engine/src/play.ts';
import { scoreHand } from '../../../engine/src/scoring.ts';
import { DEFAULT_PARAMS, LEAGUE_RULE_PARAMS, ruleBot } from '../../../engine/src/bots/ruleBot.ts';
import { sampleWorld } from '../../../engine/src/bots/monteCarlo.ts';
import { createRng, shuffle, type Rng } from '../../../engine/src/rng.ts';
import type { TableState } from '../game/table.ts';
import { coachHint, hintKey, type Hint } from './coach.ts';
import { actionKey } from './bidding.ts';

/** One choice you had, and what it was worth. */
export interface ReviewOption {
  key: string;
  label: string;
  /** Average net points for your team over the deals tried. */
  mean: number;
  /** Two standard errors of (this choice minus the best). */
  margin: number;
}

export interface Decision {
  /** "Round one", "Trick 2", ... */
  when: string;
  /** What you did, in words: "Passed", "Played the K♥". */
  did: string;
  yourKey: string;
  options: ReviewOption[];
  /** Points a hand your choice gave away against the best (0 if it was best or close). */
  cost: number;
  /**
   * 'guide': you made the guide's move, and in this exact position another choice did clearly
   * better. Rules of thumb are averages, so it isn't counted as a mistake.
   */
  verdict: 'best' | 'close' | 'costly' | 'guide';
  /** The guide's move and why (the coach's hint at that point). */
  guide: Hint | null;
  samples: number;
  /** Whether the deals tried fitted the calls (false: too few did, so the calls were ignored). */
  callsFitted: boolean;
  /** Whether a team was close enough to winning that points past the win weren't counted. */
  capped: boolean;
}

/** A decision point: the table as it was when it was your turn, and what you did. */
export interface Turn {
  kind: 'bid' | 'card';
  table: TableState;
  bidding: BiddingState;
  play: PlayState | null;
  yourBid?: BidAction;
  yourCard?: Card;
  when: string;
}

const SAMPLES = 400;
/** Smaller gaps than this aren't worth flagging. */
const NOTICE = 0.1;

/** Every turn where you had more than one choice this hand (a blind Benny call has no right answer). */
export function turnsOf(s: TableState, seat: Seat): Turn[] {
  const turns: Turn[] = [];
  const deal = s.bidding.deal;
  let b = startBidding(deal);
  for (const ev of s.bidding.history) {
    if (ev.seat === seat && b.phase !== 'bennyCall' && legalBidActions(b).length > 1) {
      turns.push({ kind: 'bid', table: { ...s, stage: 'bidding', bidding: b, play: null }, bidding: b, play: null, yourBid: ev.action, when: bidWhen(b) });
    }
    b = applyBidAction(b, ev.action);
  }
  if (!s.play || b.phase !== 'done') return turns;
  let p = startPlay(contractOf(b), deal.dealer);
  const plays = [...s.play.tricks.flatMap((t) => t.plays), ...s.play.current.plays];
  for (const x of plays) {
    if (x.seat === seat && legalPlays(p).length > 1) {
      turns.push({ kind: 'card', table: { ...s, stage: 'playing', bidding: b, play: p }, bidding: b, play: p, yourCard: x.card, when: `Trick ${p.tricks.length + 1}` });
    }
    p = applyPlay(p, x.card);
  }
  return turns;
}

function bidWhen(b: BiddingState): string {
  switch (b.phase) {
    case 'round1': return 'Round one';
    case 'round2': return 'Round two';
    case 'discard': return 'Your discard';
    default: return 'After the call';
  }
}

function bidLabel(a: BidAction, b: BiddingState, seat: Seat): string {
  switch (a.type) {
    case 'pass': return b.phase === 'afterCall' ? 'Keep your partner' : 'Pass';
    case 'orderUp': return `${seat === b.deal.dealer ? 'Pick it up' : 'Order it up'}${a.alone ? ', alone' : ''}`;
    case 'name': return `Name ${SUIT_WORD[a.suit]}${a.alone ? ', alone' : ''}`;
    case 'goAlone': return teamOf(seat) === teamOf(b.maker!) ? 'Go alone' : 'Defend alone';
    case 'discard': return `Throw the ${cardLabel(a.card)}`;
  }
}
const SUIT_WORD = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' } as const;

const guideBot = ruleBot(DEFAULT_PARAMS);
const otherBot = ruleBot(LEAGUE_RULE_PARAMS);
const agentsFor = (seat: Seat): Agent[] => ([0, 1, 2, 3] as Seat[]).map((s) => (s === seat ? guideBot : otherBot));

/**
 * A hand's points for your team, counting only points that can still matter: a team that needs 1
 * to win gains nothing more from 2 or 4 (Alex, 3 Dec 2026: the review faulted not going alone when
 * one point won the game). Away from the end of a game this is the plain net score.
 */
function counted(points: number, team: number, seat: Seat, score: Score, target: number): number {
  const v = Math.min(points, Math.max(1, target - score[team]!));
  return team === teamOf(seat) ? v : -v;
}

function playOut(p: PlayState, agents: Agent[], score: Score, target: number, upcard: Card, seat: Seat): number {
  let s = p;
  while (s.turn !== null) s = applyPlay(s, agents[s.turn]!.play(playView(s, s.turn, score, target, upcard)));
  const r = scoreHand(s.contract, makerTricks(s));
  return counted(r.points, r.team, seat, score, target);
}

function finishFrom(b: BiddingState, agents: Agent[], score: Score, target: number, seat: Seat): number {
  let s = b;
  while (s.turn !== null) s = applyBidAction(s, agents[s.turn]!.bid(bidView(s, s.turn, score, target)));
  if (s.phase !== 'done') return 0; // thrown in
  return playOut(startPlay(contractOf(s), s.deal.dealer), agents, score, target, s.deal.upcard, seat);
}

/** A deal of the cards you couldn't see at this bidding turn, with the calls so far replayed. */
function bidWorld(b: BiddingState, seat: Seat, rng: Rng, score: Score, target: number): BiddingState | null {
  const deal = b.deal;
  const mine = deal.hands[seat]!;
  const known = new Set([...mine, deal.upcard].map(cardId));
  const rest = shuffle(newDeck().filter((c) => !known.has(cardId(c))), rng);
  const hands: Card[][] = [[], [], [], []];
  let k = 0;
  for (const s of [0, 1, 2, 3] as Seat[]) hands[s] = s === seat ? [...mine] : rest.slice(k, (k += 5));
  let w = startBidding({ dealer: deal.dealer, hands, upcard: deal.upcard, kitty: [deal.upcard, ...rest.slice(k, k + 4)] });
  for (const ev of b.history) {
    if (ev.seat === seat) {
      w = applyBidAction(w, ev.action);
      continue;
    }
    const a = otherBot.bid(bidView(w, ev.seat, score, target));
    // Someone else's discard is hidden from you, so any discard fits.
    if (a.type === 'discard' ? ev.action.type !== 'discard' : actionKey(a) !== actionKey(ev.action)) return null;
    w = applyBidAction(w, a);
  }
  return w;
}

/**
 * Whether a deal of the hidden cards during play fits the calls: rebuild everyone's original hand
 * (the cards they hold plus the ones they've played; the dealer who picked up swaps the upcard
 * for a random discard), deal the rest to anyone sitting out and to the kitty, and replay the
 * bidding. Card-play review, 29 Nov 2026: before, card checks ignored what the calls revealed.
 * Returns the check, with everything that's the same for every deal worked out once.
 */
function callsFitter(b: BiddingState, p: PlayState, seat: Seat, score: Score, target: number): (hands: Card[][], rng: Rng) => boolean {
  const deal = b.deal;
  const plays = [...p.tricks.flatMap((t) => t.plays), ...p.current.plays];
  const playedBy = ([0, 1, 2, 3] as Seat[]).map((s) => plays.filter((x) => x.seat === s).map((x) => x.card));
  const deck = newDeck();
  const ids = new Map(deck.map((c) => [c, cardId(c)]));
  const upId = cardId(deal.upcard);
  return (hands, rng) => fits(hands, rng);

  function fits(hands: Card[][], rng: Rng): boolean {
  const orig: Card[][] = [[], [], [], []];
  for (const s of [0, 1, 2, 3] as Seat[]) {
    orig[s] = s === seat ? [...deal.hands[seat]!] : [...(hands[s] ?? []), ...playedBy[s]!];
  }
  const taken = new Set([...orig.flat().map(cardId), upId]);
  let rest = shuffle(deck.filter((c) => !taken.has(ids.get(c)!)), rng);
  const dealer = deal.dealer;
  if (dealer !== seat && p.contract.dealerPickedUp) {
    // The dealer's hand includes the upcard; their original hand had their (unseen) discard instead.
    const i = orig[dealer]!.findIndex((c) => cardId(c) === upId);
    if (i < 0 || rest.length === 0) return false;
    orig[dealer]!.splice(i, 1, rest[0]!);
    rest = rest.slice(1);
  }
  for (const s of [0, 1, 2, 3] as Seat[]) {
    const need = 5 - orig[s]!.length; // players sitting out: their face-down cards
    if (need > 0) {
      orig[s]!.push(...rest.slice(0, need));
      rest = rest.slice(need);
    }
  }
  let w = startBidding({ dealer, hands: orig, upcard: deal.upcard, kitty: [deal.upcard, ...rest] });
  for (const ev of b.history) {
    if (ev.seat === seat) {
      w = applyBidAction(w, ev.action);
      continue;
    }
    const a = otherBot.bid(bidView(w, ev.seat, score, target));
    if (a.type === 'discard' ? ev.action.type !== 'discard' : actionKey(a) !== actionKey(ev.action)) return false;
    w = applyBidAction(w, a);
  }
  return true;
  }
}

/** Fewer deals than this fitting the calls, and a card check falls back to ignoring the calls. */
const MIN_FITTING = 100;

function summarise(keys: string[], labels: string[], per: number[][], n: number): ReviewOption[] {
  const means = per.map((xs) => xs.reduce((a, x) => a + x, 0) / Math.max(1, n));
  const best = means.indexOf(Math.max(...means));
  return keys.map((key, i) => {
    const d = per[i]!.map((x, j) => x - per[best]![j]!);
    const md = d.reduce((a, x) => a + x, 0) / Math.max(1, n);
    const sd = Math.sqrt(Math.max(0, d.reduce((a, x) => a + x * x, 0) / Math.max(1, n) - md * md));
    return { key, label: labels[i]!, mean: means[i]!, margin: n > 0 ? (2 * sd) / Math.sqrt(n) : 0 };
  });
}

/** Measure one of your turns. Takes a fraction of a second. */
export function checkTurn(t: Turn, seat: Seat, seed: number): Decision {
  const rng = createRng(seed);
  const score = t.table.summary?.scoreBefore ?? t.table.score;
  const target = t.table.target;
  const agents = agentsFor(seat);
  let keys: string[], labels: string[], yourKey: string, did: string;
  let callsFitted = true;
  const per: number[][] = [];
  let n = 0;

  if (t.kind === 'card') {
    const p = t.play!;
    const legal = legalPlays(p);
    keys = legal.map(cardId);
    labels = legal.map((c) => `Play the ${cardLabel(c)}`);
    yourKey = cardId(t.yourCard!);
    did = `Played the ${cardLabel(t.yourCard!)}`;
    legal.forEach(() => per.push([]));
    const v = playView(p, seat, score, target, t.bidding.deal.upcard);
    // Deals that fit the calls first; if too few fit (an unusual set of calls), ignore the calls.
    const fitsCalls = callsFitter(t.bidding, p, seat, score, target);
    const fitting: Card[][][] = [];
    for (let i = 0; i < SAMPLES * 40 && fitting.length < SAMPLES; i++) {
      const hands = sampleWorld(v, rng);
      if (hands && fitsCalls(hands, rng)) fitting.push(hands);
    }
    callsFitted = fitting.length >= MIN_FITTING;
    const worlds = callsFitted ? fitting : [];
    for (let i = 0; !callsFitted && i < SAMPLES * 3 && worlds.length < SAMPLES; i++) {
      const hands = sampleWorld(v, rng);
      if (hands) worlds.push(hands);
    }
    for (const hands of worlds) {
      const w: PlayState = { ...p, hands: p.hands.map((h, s) => (s === seat ? h : hands[s] ?? [])) };
      n++;
      legal.forEach((c, j) => per[j]!.push(playOut(applyPlay(w, c), agents, score, target, t.bidding.deal.upcard, seat)));
    }
  } else {
    const b = t.bidding;
    const options = legalBidActions(b);
    keys = options.map(actionKey);
    labels = options.map((a) => bidLabel(a, b, seat));
    yourKey = actionKey(t.yourBid!);
    did = bidLabel(t.yourBid!, b, seat).replace(/^Pass$/, 'Passed').replace(/^Keep your partner$/, 'Kept your partner').replace(/^Pick it up/, 'Picked it up');
    options.forEach(() => per.push([]));
    for (let i = 0; i < SAMPLES * 40 && n < SAMPLES; i++) {
      const w = bidWorld(b, seat, rng, score, target);
      if (!w || w.turn !== seat) continue;
      n++;
      options.forEach((a, j) => per[j]!.push(finishFrom(applyBidAction(w, a), agents, score, target, seat)));
    }
  }

  const options = summarise(keys, labels, per, n);
  const best = options.reduce((a, o) => (o.mean > a.mean ? o : a));
  const yours = options.find((o) => o.key === yourKey) ?? best;
  const gap = best.mean - yours.mean;
  const guide = coachHint(t.table, seat);
  const followedGuide = guide !== null && hintKey(guide) === yourKey;
  const verdict = yours === best ? 'best' : gap <= Math.max(NOTICE, yours.margin) ? 'close' : followedGuide ? 'guide' : 'costly';
  return {
    when: t.when,
    did,
    yourKey,
    options: options.sort((a, b) => b.mean - a.mean),
    cost: verdict === 'costly' || verdict === 'guide' ? gap : 0,
    verdict,
    guide,
    samples: n,
    callsFitted,
    capped: score.some((x) => target - x < 4),
  };
}
