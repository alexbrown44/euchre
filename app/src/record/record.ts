// "Your record": every finished game against the bots, kept in this browser only (like the saved
// game and quiz progress). Each game keeps one short line per hand, and each of your calling
// decisions is checked against what the League bot would have done with the same cards.
// The League bot calls by the rule bot's rules (DEFAULT_PARAMS), so the check is instant.
//
// Stored so it can be uploaded later (to sync between devices) without changing shape.

import { cardId, SUIT_NAME, type Suit } from '../../../engine/src/cards.ts';
import { leftOf, partnerOf, teamOf, type Seat } from '../../../engine/src/deal.ts';
import type { BidAction, BidPhase, BiddingState } from '../../../engine/src/bidding.ts';
import { bidView } from '../../../engine/src/game.ts';
import { DEFAULT_PARAMS, ruleBot } from '../../../engine/src/bots/ruleBot.ts';
import type { TableState } from '../game/table.ts';
import type { Difficulty } from '../game/bots.ts';
import { coachHint } from '../learn/coach.ts';
import { actionKey } from '../learn/bidding.ts';

/** You always sit in seat 0. */
const ME: Seat = 0;

const leagueCalls = ruleBot(DEFAULT_PARAMS, 'League');

// ---------------------------------------------------------------------------
// What's kept

/** Ways your call can differ from the League bot's. */
export type DiffKind =
  | 'passedCall' | 'weakCall' | 'otherSuit' | 'missedLoner' | 'riskyLoner' | 'missedDefendAlone' | 'riskyDefendAlone';

export const KINDS: { kind: DiffKind; label: string; blurb: string }[] = [
  { kind: 'passedCall', label: 'Passed a calling hand', blurb: 'you passed and the League bot would have called' },
  { kind: 'weakCall', label: 'Called a weak hand', blurb: 'you called and the League bot would have passed' },
  { kind: 'otherSuit', label: 'Named a different suit', blurb: 'you both called in round two, but different suits' },
  { kind: 'missedLoner', label: 'Missed a loner', blurb: 'the League bot would have gone alone; you kept your partner' },
  { kind: 'riskyLoner', label: 'Went alone on a risky hand', blurb: 'you went alone and the League bot would have kept its partner' },
  { kind: 'missedDefendAlone', label: 'Missed defending alone', blurb: 'the League bot would have defended alone; you didn\'t' },
  { kind: 'riskyDefendAlone', label: 'Defended alone on a risky hand', blurb: 'you defended alone and the League bot wouldn\'t have' },
];

export type CallPhase = 'round1' | 'round2' | 'afterCall';

/** One decision where you and the League bot differed, with what's needed to show the hand. */
export interface Diff {
  kind: DiffKind;
  hand: number;
  phase: CallPhase;
  dealer: Seat;
  /** Your cards then (card ids). */
  cards: string[];
  upcard: string;
  /** Trumps, for a decision after the call. */
  trump: Suit | null;
  score: [number, number];
  you: string;
  bot: string;
  /** The guide's reason, when the guide's written rule agrees with the bot. */
  why: string | null;
  /** Points to your side from that hand (negative: to the other side); null until it's played. */
  result: number | null;
}

export interface HandLine {
  n: number;
  dealer: Seat;
  /** null: thrown in. */
  maker: Seat | null;
  /** 1 or 2; 0 for the blind call on a turned-up Benny. */
  round: 0 | 1 | 2;
  loner: Seat | null;
  loneDefender: Seat | null;
  /** Tricks the makers took. */
  tricks: number;
  /** Points to your side (negative: to the other side). */
  points: number;
}

export interface GameLine {
  id: number;
  date: string;
  level: Difficulty;
  target: number;
  score: [number, number];
  won: boolean;
  hands: HandLine[];
  /** Calling decisions checked against the League bot. */
  checked: number;
  diffs: Diff[];
}

interface Pending {
  id: number;
  hands: HandLine[];
  checked: number;
  diffs: Diff[];
}

const KEY = 'euchre.record.v1';
const PENDING = 'euchre.record.pending.v1';
/** Keep at most this many games (the oldest go first). */
const MAX_GAMES = 2000;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked (private windows); the record then isn't kept.
  }
}

export const loadGames = (): GameLine[] => read<{ games?: GameLine[] }>(KEY, {}).games ?? [];
export const clearRecord = (): void => {
  write(KEY, null);
  write(PENDING, null);
};

/** Games in progress, by id: a saved game and a review game can be under way at once. */
type PendingAll = Record<string, Pending>;
/** Games in progress to keep (a game left unfinished long ago is dropped). */
const MAX_PENDING = 5;

function pendingFor(id: number): Pending {
  return read<PendingAll>(PENDING, {})[id] ?? { id, hands: [], checked: 0, diffs: [] };
}

function savePending(p: Pending | null, id: number): void {
  const all = read<PendingAll>(PENDING, {});
  delete all[id];
  const kept = Object.values(all).slice(-(MAX_PENDING - 1));
  const next: PendingAll = {};
  for (const x of kept) next[x.id] = x;
  if (p) next[id] = p;
  write(PENDING, next);
}

// ---------------------------------------------------------------------------
// Checking a decision

/** How your call differs from the bot's, or null if it doesn't. */
export function classify(phase: CallPhase, you: BidAction, bot: BidAction, onMakers: boolean): DiffKind | null {
  if (phase === 'afterCall') {
    const y = you.type === 'goAlone';
    const b = bot.type === 'goAlone';
    if (y === b) return null;
    if (onMakers) return b ? 'missedLoner' : 'riskyLoner';
    return b ? 'missedDefendAlone' : 'riskyDefendAlone';
  }
  const yCall = you.type === 'orderUp' || you.type === 'name';
  const bCall = bot.type === 'orderUp' || bot.type === 'name';
  if (!yCall && !bCall) return null;
  if (!yCall) return 'passedCall';
  if (!bCall) return 'weakCall';
  if (you.type === 'name' && bot.type === 'name' && you.suit !== bot.suit) return 'otherSuit';
  const yAlone = 'alone' in you && you.alone;
  const bAlone = 'alone' in bot && bot.alone;
  if (yAlone === bAlone) return null;
  return bAlone ? 'missedLoner' : 'riskyLoner';
}

/** A call in plain words. */
export function callWords(phase: CallPhase, a: BidAction, dealer: Seat, onMakers: boolean): string {
  switch (a.type) {
    case 'pass':
      return phase === 'afterCall' ? (onMakers ? 'Play with your partner' : 'Defend with your partner') : 'Pass';
    case 'goAlone':
      return onMakers ? 'Go alone' : 'Defend alone';
    case 'orderUp':
      if (ME === partnerOf(dealer)) return 'Up and Down (alone)';
      return `${ME === dealer ? 'Pick it up' : 'Order it up'}${a.alone ? ', alone' : ''}`;
    case 'name':
      return `Call ${SUIT_NAME[a.suit].toLowerCase()}${a.alone ? ', alone' : ''}`;
    case 'discard':
      return 'Discard';
  }
}

const checkedPhase = (p: BidPhase): p is CallPhase => p === 'round1' || p === 'round2' || p === 'afterCall';

/**
 * Your call, about to be made: check it against the League bot's and keep the result.
 * Discards and the blind call on a turned-up Benny aren't checked (there's no right answer to a
 * blind call, and discards aren't calls).
 */
export function noteDecision(id: number, s: TableState, you: BidAction): void {
  const b: BiddingState = s.bidding;
  if (s.stage !== 'bidding' || b.turn !== ME || !checkedPhase(b.phase)) return;
  const phase = b.phase;
  const bot = leagueCalls.bid(bidView(b, ME, s.score, s.target));
  const onMakers = b.maker !== null && teamOf(b.maker) === teamOf(ME);
  const p = pendingFor(id);
  p.checked++;
  const kind = classify(phase, you, bot, onMakers);
  if (kind) {
    const hint = coachHint(s, ME);
    const guideAgrees = hint?.bid && actionKey(hint.bid) === actionKey(bot);
    const rule = guideAgrees ? hint!.why.find((w) => w.startsWith('The guide:')) ?? null : null;
    const late = s.score[0] >= s.target - 2 || s.score[1] >= s.target - 2;
    const why = rule ?? (late ? 'Near the end of a game the score changes the best call: see "Playing to the score" in the guide.' : null);
    p.diffs.push({
      kind, hand: s.handNumber, phase, dealer: b.deal.dealer,
      cards: b.hands[ME]!.map(cardId), upcard: cardId(b.deal.upcard), trump: phase === 'afterCall' ? b.trump : null,
      score: [s.score[0], s.score[1]],
      you: callWords(phase, you, b.deal.dealer, onMakers), bot: callWords(phase, bot, b.deal.dealer, onMakers),
      why, result: null,
    });
  }
  savePending(p, id);
}

/** A hand has been scored (or thrown in): keep its line. */
export function noteHand(id: number, s: TableState): void {
  if (s.stage !== 'handEnd' || !s.summary) return;
  const p = pendingFor(id);
  if (p.hands.some((h) => h.n === s.handNumber)) return;
  const sum = s.summary;
  const c = sum.contract;
  const made = s.bidding.history.find((e) => e.action.type === 'orderUp' || e.action.type === 'name');
  const points = sum.result ? (sum.result.team === teamOf(ME) ? sum.result.points : -sum.result.points) : 0;
  p.hands.push({
    n: s.handNumber, dealer: s.dealer, maker: c?.maker ?? null,
    round: made?.phase === 'round1' ? 1 : made?.phase === 'round2' ? 2 : 0,
    loner: c?.makerLoner ?? null, loneDefender: c?.loneDefender ?? null,
    tricks: sum.makerTricks, points,
  });
  for (const d of p.diffs) if (d.hand === s.handNumber && d.result === null) d.result = points;
  savePending(p, id);
}

/** The game is over: add it to your record. */
export function finishGame(id: number, s: TableState, level: Difficulty): void {
  if (s.winner === null) return;
  const games = loadGames();
  if (games.some((g) => g.id === id)) return;
  const p = pendingFor(id);
  games.push({
    id, date: new Date().toISOString(), level, target: s.target, score: [s.score[0], s.score[1]], won: s.winner === teamOf(ME),
    hands: p.hands, checked: p.checked, diffs: p.diffs,
  });
  write(KEY, { games: games.slice(-MAX_GAMES) });
  savePending(null, id);
}

/** One game's calls checked so far (finished or still being recorded), or null if none. */
export function gameCalls(id: number): { checked: number; differed: number } | null {
  const g = loadGames().find((x) => x.id === id) ?? read<PendingAll>(PENDING, {})[id];
  return g && g.checked > 0 ? { checked: g.checked, differed: g.diffs.length } : null;
}

// ---------------------------------------------------------------------------
// Adding it up

/** Where a decision was made, as a quiz topic (see learn/topics.ts). */
export function diffTopic(d: Pick<Diff, 'phase' | 'dealer'>): string {
  if (d.phase === 'afterCall') return 'bid:after-call';
  const role = ME === d.dealer ? 'dealer' : ME === partnerOf(d.dealer) ? 'partner' : ME === leftOf(d.dealer) ? 'left' : 'right';
  if (d.phase === 'round1') return `bid:r1-${role}`;
  return role === 'dealer' ? 'bid:r2-dealer' : role === 'partner' ? 'bid:r2-partner' : 'bid:r2-defending';
}

const WHERE: Record<string, string> = {
  'bid:r1-left': 'left of the dealer in round one',
  'bid:r1-partner': 'as the dealer\'s partner in round one',
  'bid:r1-right': 'right of the dealer in round one',
  'bid:r1-dealer': 'as dealer in round one',
  'bid:r2-defending': 'left or right of the dealer in round two',
  'bid:r2-partner': 'as the dealer\'s partner in round two',
  'bid:r2-dealer': 'as dealer in round two',
  'bid:after-call': 'after trumps were made',
};
export const whereText = (topic: string): string => WHERE[topic] ?? '';

export function roleText(d: Pick<Diff, 'dealer'>): string {
  if (ME === d.dealer) return 'you were dealer';
  if (ME === partnerOf(d.dealer)) return 'you were the dealer\'s partner';
  return ME === leftOf(d.dealer) ? 'you were left of the dealer' : 'you were right of the dealer';
}

export interface KindSummary {
  kind: DiffKind;
  label: string;
  count: number;
  /** The situation most of them were in, if at least half were (and there were 3 or more). */
  mostly: { topic: string; count: number } | null;
  /** For "Called a weak hand": how many of those calls were euchred. */
  euchred: number;
}

export interface Rate {
  you: number;
  /** How many hands or calls it's out of. */
  of: number;
  enough: boolean;
}

export interface Summary {
  games: number;
  won: number;
  streak: number;
  bestStreak: number;
  checked: number;
  agreed: number;
  kinds: KindSummary[];
  rates: { callTrump: Rate; euchredCalling: Rate; euchreMakers: Rate; lonersMarched: Rate };
}

/** How many before a rate means much: hands for calling, calls for euchres, loners for loners. */
export const ENOUGH = { callTrump: 100, euchredCalling: 30, euchreMakers: 30, lonersMarched: 10 };

const rate = (n: number, of: number, need: number): Rate => ({ you: of ? n / of : 0, of, enough: of >= need });

export function summarize(games: GameLine[]): Summary {
  let streak = 0;
  let bestStreak = 0;
  for (const g of games) {
    streak = g.won ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const diffs = games.flatMap((g) => g.diffs);
  const checked = games.reduce((a, g) => a + g.checked, 0);
  const kinds = KINDS.map(({ kind, label }) => {
    const mine = diffs.filter((d) => d.kind === kind);
    const byTopic = new Map<string, number>();
    for (const d of mine) byTopic.set(diffTopic(d), (byTopic.get(diffTopic(d)) ?? 0) + 1);
    const top = [...byTopic.entries()].sort((a, b) => b[1] - a[1])[0];
    const mostly = top && mine.length >= 3 && top[1] * 2 >= mine.length ? { topic: top[0], count: top[1] } : null;
    return { kind, label, count: mine.length, mostly, euchred: mine.filter((d) => d.result !== null && d.result < 0).length };
  }).filter((k) => k.count > 0);

  const hands = games.flatMap((g) => g.hands);
  const calls = hands.filter((h) => h.maker === ME);
  const oppCalls = hands.filter((h) => h.maker !== null && teamOf(h.maker) !== teamOf(ME));
  const loners = hands.filter((h) => h.loner === ME);
  return {
    games: games.length,
    won: games.filter((g) => g.won).length,
    streak,
    bestStreak,
    checked,
    agreed: checked - diffs.length,
    kinds,
    rates: {
      callTrump: rate(calls.length, hands.length, ENOUGH.callTrump),
      euchredCalling: rate(calls.filter((h) => h.tricks < 3).length, calls.length, ENOUGH.euchredCalling),
      euchreMakers: rate(oppCalls.filter((h) => h.tricks < 3).length, oppCalls.length, ENOUGH.euchreMakers),
      lonersMarched: rate(loners.filter((h) => h.tricks === 5).length, loners.length, ENOUGH.lonersMarched),
    },
  };
}
