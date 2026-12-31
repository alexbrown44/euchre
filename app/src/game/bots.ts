// Bot players for each difficulty level, built from the simulator's bots.

import type { Agent } from '../../../engine/src/game.ts';
import { DEFAULT_PARAMS, INITIAL_PARAMS, ruleBot } from '../../../engine/src/bots/ruleBot.ts';
import { monteCarloBot } from '../../../engine/src/bots/monteCarlo.ts';
import { createRng } from '../../../engine/src/rng.ts';

// Internal names, kept so saved games and settings still load. Shown as Beginner, Regular and
// League (renamed from Easy, Medium and Hard, 2 Dec 2026).
export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: { id: Difficulty; label: string; blurb: string }[] = [
  { id: 'easy', label: 'Beginner', blurb: 'simple habits, and the odd slip in card play.' },
  { id: 'medium', label: 'Regular', blurb: 'calls and plays by the strategy guide’s rules.' },
  { id: 'hard', label: 'League', blurb: 'calls like Regular, but plays its cards better: it works out who holds what from the calls, and thinks ahead.' },
];

/** Chance a Beginner bot plays a random legal card instead of its chosen one. */
const EASY_SLIP = 0.2;

export function makeBot(level: Difficulty, seed: number): Agent {
  switch (level) {
    case 'easy': {
      // The first-guess settings from before any experiments, with none of the later rules.
      const base = ruleBot({
        ...INITIAL_PARAMS,
        cardPlay: 'basic',
        discardRule: 'basic',
        lonerPlay: false,
        scoreAware: false,
        seatAware: false,
        round2TrumpRule: false,
        finding25: false,
        dealerRound2Rule: false,
        lastTrumpsFirst: false,
        cheapTrump: undefined,
      }, 'Beginner');
      const rng = createRng(seed);
      return {
        name: 'Beginner',
        bid: (v) => base.bid(v),
        play: (v) => (rng() < EASY_SLIP ? v.legal[Math.floor(rng() * v.legal.length)]! : base.play(v)),
      };
    }
    case 'medium':
      return ruleBot(DEFAULT_PARAMS, 'Regular');
    case 'hard':
      // Imagines only deals that fit the calls made (2 Dec 2026: 52.6% of 20,400 games against
      // the Hard bot that ignored them, and more trump leads). A maker on lead always leads the best
      // trump still out (3 Dec 2026, Alex's rule: 50.2% ±0.7 of 20,400 games, so no cost, and predictable).
      // A defender on the opening lead doesn't lead trump while holding another suit (9 Dec 2026,
      // Finding 21: its trump leads cost 0.07 a hand, 0.15 with the Benny or the Right Bower).
      // The makers going outside with an Ace lead it, and a loner leads their best outside card
      // (26 Dec 2026, Alex's question: 49.9% ±0.7 of 20,000 games, so no cost; the Ace is +0.07 a time).
      // It never trumps its partner's winning outside Ace, unless it holds only trumps or an opponent
      // still to play is known to be out of the suit (26 Dec 2026, Alex's rule: 50.2% ±0.7 of 20,000
      // games; trumping it cost 0.12 a time).
      // When its partner has trumped in and is winning, it's last to play, so it never uses a trump of its own unless
      // it holds only trumps (30 Dec 2026, Alex's rule: +0.15 ±0.06 each time it changes the card).
      // When an opponent has trumped an outside lead, it never throws a trump too low to win while it holds an outside
      // card (31 Dec 2026, Alex's question, Finding 29: over all such turns the low trump cost 0.33 ±0.03).
      // Out of the suit led, it never throws an outside Ace while it holds a lower outside card (27 Dec
      // 2026, Alex's rule: throwing it cost 0.07 a time with four players, nothing measurable in loner
      // hands), except with somebody alone and an opponent known to be out of the Ace's suit.
      // A maker on lead when nobody else can hold a trump leads their own last trumps before going outside
      // (27 Dec 2026, Alex's rule, Finding 26: +0.28 for a loner without a sure outside card, never a cost).
      // It doesn't win a trick with an unbeatable trump when a smaller one is winning, nor with a bigger trump than
      // needed when nobody left to play can beat the smaller one, and it imagines the others doing the same
      // (28 Dec 2026, Alex's question, Finding 27: +0.017 ±0.012 a hand over 10,600 deals).
      return monteCarloBot({
        worlds: 40, params: DEFAULT_PARAMS, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true, bestOutsideLead: true,
        leavePartnersAce: true, leavePartnersTrump: true, noUnderTrump: true, keepOutsideAce: true, lastTrumpsFirst: true, cheapTrump: 'best',
      }, 'League');
  }
}
