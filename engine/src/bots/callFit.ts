// Do the calls fit an imagined deal? Used by the Monte Carlo bot to keep only the deals of the
// hidden cards in which everyone would have called as they actually did.
//
// The check rebuilds every player's hand as it was dealt (the cards they hold now plus the ones
// they've played; a dealer who picked up swaps the upcard back for a discard), deals whatever is
// left to anyone sitting out and to the kitty, then replays the calls. The player's own calls
// are replayed as made; for everyone else a calling bot is asked what it would have said, and
// the deal fits only if every answer matches, including the discard the dealer is imagined to
// have made (it's hidden, so it's guessed: one the dealer would actually throw).
//
// It only reads the player's own view (PlayView), so the bot still never peeks.

import { cardId, type Card } from '../cards.ts';
import { newDeck } from '../deck.ts';
import type { Seat } from '../deal.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../bidding.ts';
import { bidView, type Agent, type PlayView } from '../game.ts';
import { shuffle, type Rng } from '../rng.ts';

const SEATS = [0, 1, 2, 3] as Seat[];

function sameAction(a: BidAction, b: BidAction): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'orderUp' && b.type === 'orderUp') return a.alone === b.alone;
  if (a.type === 'name' && b.type === 'name') return a.suit === b.suit && a.alone === b.alone;
  if (a.type === 'discard' && b.type === 'discard') return cardId(a.card) === cardId(b.card);
  return true;
}

/**
 * A check for imagined deals (hands by seat, as sampleWorld returns them), or null when the
 * view carries no calls. `bidder` stands in for the other players' calls.
 */
export function callsFitter(v: PlayView, bidder: Agent): ((hands: Card[][], rng: Rng) => boolean) | null {
  if (!v.calls?.length) return null;
  const calls = v.calls;
  const plays = [...v.tricks.flatMap((t) => t.plays), ...v.current.plays];
  const playedBy = SEATS.map((s) => plays.filter((p) => p.seat === s).map((p) => p.card));
  const upId = cardId(v.upcard);
  const deck = newDeck();

  // My hand as dealt: what I hold and have played; as the dealer who picked up, the upcard
  // goes back and my discard returns.
  let mine = [...v.hand, ...playedBy[v.seat]!];
  if (v.seat === v.dealer && v.dealerPickedUp && v.myDiscard) {
    mine = mine.filter((c) => cardId(c) !== upId);
    mine.push(v.myDiscard);
  }

  return (hands, rng) => {
    const orig: Card[][] = [[], [], [], []];
    for (const s of SEATS) orig[s] = s === v.seat ? [...mine] : [...(hands[s] ?? []), ...playedBy[s]!];
    const taken = new Set([...orig.flat().map(cardId), upId]);
    let rest = shuffle(deck.filter((c) => !taken.has(cardId(c))), rng);
    let hiddenDiscard: Card | null = null;
    if (v.dealer !== v.seat && v.dealerPickedUp) {
      // The dealer holds the upcard now; when dealt, they had their (unseen) discard instead.
      const i = orig[v.dealer]!.findIndex((c) => cardId(c) === upId);
      if (i < 0 || rest.length === 0) return false;
      hiddenDiscard = rest[0]!;
      orig[v.dealer]!.splice(i, 1, hiddenDiscard);
      rest = rest.slice(1);
    }
    for (const s of SEATS) {
      const need = 5 - orig[s]!.length; // anyone sitting out: their face-down cards
      if (need > 0) {
        orig[s]!.push(...rest.slice(0, need));
        rest = rest.slice(need);
      }
    }
    if (orig.some((h) => h.length !== 5)) return false;

    try {
      let w: BiddingState = startBidding({ dealer: v.dealer, hands: orig, upcard: v.upcard, kitty: [v.upcard, ...rest] });
      let i = 0;
      while (w.turn !== null) {
        const seat = w.turn;
        // Another player's discard is hidden from me. The deal fits if they'd have thrown the
        // card given back to them above (so a dealer never throws an Ace they'd keep), leaving
        // the hand they've been playing from.
        if (w.phase === 'discard' && seat !== v.seat) {
          const next = calls[i];
          if (next && next.action.type === 'discard' && next.seat === seat) i++;
          const a = bidder.bid(bidView(w, seat, v.score, v.target));
          if (hiddenDiscard && !sameAction(a, { type: 'discard', card: hiddenDiscard })) return false;
          w = applyBidAction(w, a);
          continue;
        }
        const ev = calls[i++];
        if (!ev || ev.seat !== seat) return false;
        if (seat === v.seat) {
          w = applyBidAction(w, ev.action);
          continue;
        }
        const a = bidder.bid(bidView(w, seat, v.score, v.target));
        if (!sameAction(a, ev.action)) return false;
        w = applyBidAction(w, a);
      }
      return i === calls.length;
    } catch {
      return false; // an impossible rebuild (shouldn't happen): treat as not fitting
    }
  };
}
