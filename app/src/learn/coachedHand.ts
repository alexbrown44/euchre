// A coached hand: one fixed deal, played step by step with a coach explaining each move ("Your
// first hand", "Your first loner"). This file holds what the scripts share: the shape of a lesson,
// and replaying a script through the engine, so every hand is played by exactly the house rules.

import { parseCard, type Card } from '../../../engine/src/cards.ts';
import type { Deal, Seat } from '../../../engine/src/deal.ts';
import { applyBidAction, contractOf, startBidding, type BidAction, type BiddingState } from '../../../engine/src/bidding.ts';
import { applyPlay, startPlay, type PlayState } from '../../../engine/src/play.ts';

export const cards = (s: string): Card[] => s.split(' ').map(parseCard);

export type Move = { seat: Seat; bid: BidAction } | { seat: Seat; card: string };

/** A picture shown with the coach's words. */
export type Show = 'pack' | 'ladder-diamonds' | 'ladder-hearts' | 'scoring';

export interface Lesson {
  /** The other players' moves, made one at a time before the coach speaks. */
  before?: Move[];
  /** What the coach says. A blank line (\n\n) starts a new paragraph. */
  say: string;
  show?: Show;
  /** Show the trick that has just finished. */
  review?: boolean;
  /** What you're asked to do to go on (otherwise a Next button). A discard is a bid: tap the card. */
  you?: { bid: BidAction; wrong: string } | { card: string; wrong: string };
}

export interface CoachedHand {
  /** Its route in the app, and its name in the record of finished lessons. */
  id: string;
  title: string;
  /** You are seat 0, West (your left) 1, Partner 2, East (your right) 3. */
  deal: Deal;
  lessons: Lesson[];
  /** The lesson at which the cards are dealt. */
  dealtFrom: number;
  /** The score shown at the end. */
  result: { big: string; text: string };
  /** Where to go after the hand; the first is the main suggestion. */
  next: { title: string; blurb: string; route: string }[];
}

export const pass = (seat: Seat): Move => ({ seat, bid: { type: 'pass' } });
export const play = (seat: Seat, card: string): Move => ({ seat, card });

export interface TutorialTable {
  bidding: BiddingState;
  play: PlayState | null;
}

export function applyMove(t: TutorialTable, m: Move): TutorialTable {
  if ('bid' in m) {
    if (t.bidding.turn !== m.seat) throw new Error(`coached hand: seat ${m.seat} bid out of turn`);
    const bidding = applyBidAction(t.bidding, m.bid);
    const play = bidding.phase === 'done' ? startPlay(contractOf(bidding), bidding.deal.dealer) : null;
    return { bidding, play };
  }
  if (!t.play || t.play.turn !== m.seat) throw new Error(`coached hand: seat ${m.seat} played out of turn`);
  return { ...t, play: applyPlay(t.play, parseCard(m.card)) };
}

/** Your move in a lesson, as a Move. */
export function yourMove(l: Lesson): Move | null {
  if (!l.you) return null;
  return 'bid' in l.you ? { seat: 0, bid: l.you.bid } : { seat: 0, card: l.you.card };
}

/** Replay the script up to lesson `step`, with `applied` of its `before` moves made. */
export function tableAt(hand: CoachedHand, step: number, applied: number): TutorialTable {
  let t: TutorialTable = { bidding: startBidding(hand.deal), play: null };
  for (let i = 0; i <= step && i < hand.lessons.length; i++) {
    const l = hand.lessons[i]!;
    const moves = l.before ?? [];
    for (const m of i < step ? moves : moves.slice(0, applied)) t = applyMove(t, m);
    const mine = yourMove(l);
    if (i < step && mine) t = applyMove(t, mine);
  }
  return t;
}
