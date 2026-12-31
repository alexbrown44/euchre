// Monte Carlo bot: before each card it plays, it imagines many possible deals of the cards it
// can't see ("worlds"), consistent with everything it has seen. In each world it tries every
// card it could legally play and plays the rest of the hand out with rule bots. It then plays
// the card that scored best on average.
//
// It never peeks: worlds are built only from the player's own view (its hand, the cards played,
// who has shown out of a suit, and whether the dealer picked up the upcard).
//
// Bidding is delegated to the rule bot (with whatever settings are given); this bot improves
// card play, which is where the rule bots are weakest.

import { cardId, effectiveSuit, isTrump, plainRank, sameCard, trumpRank, type Card, type Suit, type SuitedCard } from '../cards.ts';
import { partnerOf, teamOf, type Seat } from '../deal.ts';
import type { Contract } from '../bidding.ts';
import { playView, type Agent, type PlayView } from '../game.ts';
import { applyPlay, makerTricks, type PlayState } from '../play.ts';
import { scoreHand } from '../scoring.ts';
import { createRng, shuffle, type Rng } from '../rng.ts';
import { highestUnseenTrump, isBoss, knowledgeOf, partnerIsWinning, unseenTrumpCount, wouldWinNow } from './knowledge.ts';
import { cheaperTrump, DEFAULT_PARAMS, lastTrumpToLead, ruleBot, type CheapTrump, type RuleBotParams } from './ruleBot.ts';
import { callsFitter } from './callFit.ts';

export interface MonteCarloOptions {
  /** Number of imagined deals per decision. More = stronger but slower. */
  worlds: number;
  /** Rule-bot settings for bidding and for playing out the imagined hands. */
  params: RuleBotParams;
  seed: number;
  /**
   * Keep only imagined deals in which everyone would have made the calls they did (Dec 2026).
   * Off by default: the deals then ignore the calls, as the bot always did before.
   */
  fitCalls?: boolean;
  /** Most deals to try per decision when looking for ones that fit the calls, per deal wanted. */
  fitTries?: number;
  /**
   * A fixed rule (Alex's question, 2 Dec 2026): a maker on lead whose highest trump is the best
   * one still out leads it, while the opponents may still hold a trump. Against a lone defender
   * the makers don't draw (Finding 13), except to cash their last trump when it's the best one
   * still out, as the guide says. Off by default.
   */
  bossTrumpLead?: boolean;
  /**
   * A fixed rule (Alex's question, 9 Dec 2026): a defender making the opening lead doesn't lead a
   * trump if they hold a card of another suit (Finding 8). The imagined deals choose among the
   * other cards. Not in loner hands, which have their own leads (Finding 13). Off by default.
   */
  defenderNoTrumpLead?: boolean;
  /**
   * A fixed rule (Alex's question, 26 Dec 2026): when the makers' side leads an outside card after
   * the first trick, it's an Ace if they hold one (both makers playing, no lone defender); a loner
   * leads a card that's sure to be the highest left in its suit, else their best. The imagined
   * deals still decide between leading trump and going outside. Off by default.
   */
  bestOutsideLead?: boolean;
  /**
   * A fixed rule (Alex's, 26 Dec 2026): never trump your partner's outside Ace while it's winning,
   * unless you hold only trumps. When an opponent still to play is known to be out of the suit, the
   * imagined deals decide. Off by default.
   */
  leavePartnersAce?: boolean;
  /**
   * A fixed rule (Alex's, 30 Dec 2026): when your partner has trumped in on an outside lead and is winning, throw
   * an outside card, unless you hold only trumps. You're always last to play then, so nobody can beat them.
   * Off by default.
   */
  leavePartnersTrump?: boolean;
  /**
   * A fixed rule (Alex's, 31 Dec 2026): on an outside lead that an opponent has trumped, don't throw a trump
   * that's too low to win while holding an outside card. The imagined deals still decide between going over
   * them and throwing off. Off by default.
   */
  noUnderTrump?: boolean;
  /**
   * A fixed rule (Alex's, 27 Dec 2026): out of the suit led, never throw an outside Ace while holding
   * a lower outside card. The one exception is a hand with somebody alone, when an opponent is known to
   * be out of the Ace's suit (throwing it scored 0.11 better there). Off by default.
   */
  keepOutsideAce?: boolean;
  /**
   * A fixed rule (Alex's, 27 Dec 2026, Finding 26): a maker on lead when nobody else can hold a trump leads
   * their own remaining trumps before going outside. Off by default.
   */
  lastTrumpsFirst?: boolean;
  /** A fixed rule (Alex's question, 28 Dec 2026): don't win with a bigger trump than needed (see cheaperTrump). Off by default. */
  cheapTrump?: CheapTrump;
}

const DEFAULTS: MonteCarloOptions = { worlds: 40, params: DEFAULT_PARAMS, seed: 1, fitCalls: false, fitTries: 30 };

export function monteCarloBot(options: Partial<MonteCarloOptions> = {}, name = 'MonteCarlo'): Agent {
  const o = { ...DEFAULTS, ...options };
  const rng = createRng(o.seed);
  const base = ruleBot(o.params);
  return {
    name,
    bid: (v) => base.bid(v),
    play: (v) => cheaperTrump(v, chooseCard(v, o, rng, base), o.cheapTrump),
  };
}

// ---------------------------------------------------------------------------
// What the player knows about hidden hands

/** Suits each seat has shown out of (failed to follow), from the tricks seen so far. */
export function knownVoids(v: PlayView): Map<Seat, Set<Suit>> {
  const voids = new Map<Seat, Set<Suit>>();
  for (const trick of [...v.tricks, v.current]) {
    const first = trick.plays[0];
    if (!first) continue;
    const led = effectiveSuit(first.card, v.trump)!;
    for (const p of trick.plays.slice(1)) {
      if (effectiveSuit(p.card, v.trump) !== led) {
        if (!voids.has(p.seat)) voids.set(p.seat, new Set());
        voids.get(p.seat)!.add(led);
      }
    }
  }
  return voids;
}

function cardsPlayedBy(v: PlayView, seat: Seat): number {
  return [...v.tricks, v.current].reduce((n, t) => n + t.plays.filter((p) => p.seat === seat).length, 0);
}

/**
 * Deal the unseen cards to the other active players at random, respecting what's known:
 * hand sizes, suits they've shown out of, and the dealer holding a picked-up upcard.
 * Returns hands indexed by seat (own hand as is, sitting-out players empty), or null if no
 * consistent deal was found (very rare).
 */
/** What a view reveals, worked out once per view: worlds are sampled many times from the same one. */
const known = new WeakMap<PlayView, { k: ReturnType<typeof knowledgeOf>; voids: Map<Seat, Set<Suit>> }>();

export function sampleWorld(v: PlayView, rng: Rng, tries = 50): Card[][] | null {
  let info = known.get(v);
  if (!info) known.set(v, (info = { k: knowledgeOf(v), voids: knownVoids(v) }));
  const { k, voids } = info;
  const active = ([0, 1, 2, 3] as Seat[]).filter((s) => !v.sittingOut.includes(s));
  const others = active.filter((s) => s !== v.seat);
  const canHold = (s: Seat, c: Card) => !voids.get(s)?.has(effectiveSuit(c, v.trump)!);

  // The dealer holds the upcard they picked up, unless it's been played (or they can't have it).
  const fixed = new Map<Seat, Card[]>();
  let pool = k.unseen;
  const upPlayed = k.played.some((c) => sameCard(c, v.upcard));
  if (v.dealerPickedUp && v.dealer !== v.seat && !upPlayed && others.includes(v.dealer) && canHold(v.dealer, v.upcard)) {
    fixed.set(v.dealer, [v.upcard]);
    pool = pool.filter((c) => !sameCard(c, v.upcard));
  }

  const need = new Map<Seat, number>();
  for (const s of others) need.set(s, 5 - cardsPlayedBy(v, s) - (fixed.get(s)?.length ?? 0));
  // Fill the most constrained players first.
  const order = [...others].sort((a, b) => (voids.get(b)?.size ?? 0) - (voids.get(a)?.size ?? 0));

  for (let attempt = 0; attempt < tries; attempt++) {
    let remaining = shuffle(pool, rng);
    const hands: Card[][] = [[], [], [], []];
    hands[v.seat] = [...v.hand];
    let ok = true;
    for (const s of order) {
      const n = need.get(s)!;
      const picked: Card[] = [];
      const rest: Card[] = [];
      for (const c of remaining) {
        if (picked.length < n && canHold(s, c)) picked.push(c);
        else rest.push(c);
      }
      if (picked.length < n) { ok = false; break; }
      hands[s] = [...(fixed.get(s) ?? []), ...picked];
      remaining = rest;
    }
    if (ok) return hands; // whatever is left over is in the kitty or a sitting-out hand
  }
  return null;
}

// ---------------------------------------------------------------------------
// Choosing a card

function stateForWorld(v: PlayView, hands: Card[][]): PlayState {
  const contract: Contract = {
    trump: v.trump,
    maker: v.maker,
    makerTeam: v.makerTeam,
    makerLoner: v.makerLoner,
    loneDefender: v.loneDefender,
    sittingOut: v.sittingOut,
    dealerPickedUp: v.dealerPickedUp,
    discard: null,
    hands: [],
  };
  return {
    contract,
    dealer: v.dealer,
    trump: v.trump,
    active: ([0, 1, 2, 3] as Seat[]).filter((s) => !v.sittingOut.includes(s)),
    hands,
    tricks: v.tricks,
    current: v.current,
    tricksWon: v.tricksWon,
    turn: v.seat,
  };
}

/** Play the hand out with rule bots and return net points for `seat`'s team. */
function rollout(state: PlayState, seat: Seat, policy: Agent, v: PlayView): number {
  let s = state;
  while (s.turn !== null) s = applyPlay(s, policy.play(playView(s, s.turn, v.score, v.target, v.upcard)));
  const result = scoreHand(s.contract, makerTricks(s));
  return result.team === teamOf(seat) ? result.points : -result.points;
}

/** Fewer deals than this fit the calls, and the calls are ignored for this decision. */
const MIN_FITTING_SHARE = 0.25;

/** How often the calls were used (for experiments): decisions with and without enough fitting deals. */
export const fitStats = { fitted: 0, fellBack: 0 };

/** The deals to try each card in: ones that fit the calls when asked for and enough do, else any. */
export function imaginedDeals(v: PlayView, o: MonteCarloOptions, rng: Rng, bidder: Agent): Card[][][] {
  const fits = o.fitCalls ? callsFitter(v, bidder) : null;
  if (fits) {
    const fitting: Card[][][] = [];
    const tries = o.worlds * (o.fitTries ?? 30);
    for (let i = 0; i < tries && fitting.length < o.worlds; i++) {
      const hands = sampleWorld(v, rng);
      if (hands && fits(hands, rng)) fitting.push(hands);
    }
    if (fitting.length >= Math.ceil(o.worlds * MIN_FITTING_SHARE)) {
      fitStats.fitted++;
      return fitting;
    }
    fitStats.fellBack++;
  }
  const deals: Card[][][] = [];
  for (let w = 0; w < o.worlds; w++) {
    const hands = sampleWorld(v, rng);
    if (hands) deals.push(hands);
  }
  return deals;
}

/** The maker's boss trump to lead, if bossTrumpLead applies here. */
export function bossTrumpToLead(v: PlayView): Card | null {
  if (v.current.plays.length > 0 || teamOf(v.seat) !== v.makerTeam) return null;
  const trumps = v.legal.filter((c) => isTrump(c, v.trump));
  if (trumps.length === 0) return null;
  const k = knowledgeOf(v);
  if (v.loneDefender !== null) {
    // Against a lone defender: only the last trump, and only when it's the best still out.
    const last = trumps.length === 1 && v.makerLoner === null ? trumps[0]! : null;
    return last && trumpRank(last, v.trump) > highestUnseenTrump(k, v.trump) ? last : null;
  }
  if (unseenTrumpCount(k, v.trump) === 0) return null;
  const top = trumps.reduce((a, c) => (trumpRank(c, v.trump) > trumpRank(a, v.trump) ? c : a));
  return trumpRank(top, v.trump) > highestUnseenTrump(k, v.trump) ? top : null;
}

/** The cards a defender may open with under defenderNoTrumpLead: anything but a trump, if they can. */
export function defenderLeadChoices(v: PlayView): Card[] {
  const opening = v.tricks.length === 0 && v.current.plays.length === 0;
  if (!opening || teamOf(v.seat) === v.makerTeam || v.makerLoner !== null || v.loneDefender !== null) return [...v.legal];
  const other = v.legal.filter((c) => !isTrump(c, v.trump));
  return other.length > 0 ? other : [...v.legal];
}

/** The outside cards the makers may lead under bestOutsideLead, or null if the rule doesn't apply. */
export function outsideLeadChoices(v: PlayView): Card[] | null {
  if (v.current.plays.length > 0 || v.tricks.length === 0 || teamOf(v.seat) !== v.makerTeam) return null;
  const outside = v.legal.filter((c): c is SuitedCard => c.kind === 'suited' && !isTrump(c, v.trump));
  if (outside.length === 0) return null;
  if (v.makerLoner === v.seat) {
    const k = knowledgeOf(v);
    const sure = outside.filter((c) => isBoss(c, k, v.trump));
    const from = sure.length > 0 ? sure : outside;
    const top = Math.max(...from.map(plainRank));
    return from.filter((c) => plainRank(c) === top);
  }
  if (v.makerLoner !== null || v.loneDefender !== null) return null;
  const aces = outside.filter((c) => c.rank === 'A');
  return aces.length > 0 ? aces : null;
}

/** The cards that leave partner's winning outside Ace alone, or null if leavePartnersAce doesn't apply. */
export function leaveAceChoices(v: PlayView): Card[] | null {
  const partner = v.current.plays.find((p) => p.seat === partnerOf(v.seat))?.card;
  if (partner?.kind !== 'suited' || partner.rank !== 'A' || isTrump(partner, v.trump) || !partnerIsWinning(v)) return null;
  const others = v.legal.filter((c) => !isTrump(c, v.trump));
  if (others.length === 0 || others.length === v.legal.length) return null;
  const led = effectiveSuit(v.current.plays[0]!.card, v.trump)!;
  const voids = knownVoids(v);
  const toPlay = ([0, 1, 2, 3] as Seat[]).filter((s) => s !== v.seat && !v.sittingOut.includes(s) && !v.current.plays.some((p) => p.seat === s));
  return toPlay.some((s) => voids.get(s)?.has(led)) ? null : others;
}

/** The outside cards to throw on a trick partner has trumped and is winning, or null if leavePartnersTrump doesn't apply. */
export function leaveTrumpChoices(v: PlayView): Card[] | null {
  const lead = v.current.plays[0]?.card;
  const partner = v.current.plays.find((p) => p.seat === partnerOf(v.seat))?.card;
  if (!lead || !partner || isTrump(lead, v.trump) || !isTrump(partner, v.trump) || !partnerIsWinning(v)) return null;
  const others = v.legal.filter((c) => !isTrump(c, v.trump));
  return others.length === 0 || others.length === v.legal.length ? null : others;
}

/** The cards left once trumps too low to win an opponent's trumped trick are taken out, or null if noUnderTrump doesn't apply. */
export function underTrumpChoices(v: PlayView): Card[] | null {
  const lead = v.current.plays[0]?.card;
  if (!lead || isTrump(lead, v.trump) || partnerIsWinning(v) || !v.legal.some((c) => !isTrump(c, v.trump))) return null;
  const others = v.legal.filter((c) => !isTrump(c, v.trump) || wouldWinNow(v, c));
  return others.length === v.legal.length ? null : others;
}

/** The lower outside cards to throw instead of `card`, lowest first, or null if keepOutsideAce doesn't apply. */
export function throwInstead(v: PlayView, card: Card): Card[] | null {
  const lead = v.current.plays[0];
  if (!lead || card.kind !== 'suited' || card.rank !== 'A' || isTrump(card, v.trump)) return null;
  if (card.suit === effectiveSuit(lead.card, v.trump)) return null; // following suit
  const lower = v.legal
    .filter((c): c is SuitedCard => c.kind === 'suited' && c.rank !== 'A' && !isTrump(c, v.trump))
    .sort((a, b) => plainRank(a) - plainRank(b));
  if (lower.length === 0) return null;
  if (v.makerLoner !== null || v.loneDefender !== null) {
    const voids = knownVoids(v);
    const opponents = ([0, 1, 2, 3] as Seat[]).filter((s) => teamOf(s) !== teamOf(v.seat) && !v.sittingOut.includes(s));
    if (opponents.some((s) => voids.get(s)?.has(card.suit))) return null;
  }
  return lower;
}

function chooseCard(v: PlayView, o: MonteCarloOptions, rng: Rng, policy: Agent): Card {
  if (v.legal.length === 1) return v.legal[0]!;
  if (o.lastTrumpsFirst) {
    const last = lastTrumpToLead(v);
    if (last) return last;
  }
  if (o.bossTrumpLead) {
    const boss = bossTrumpToLead(v);
    if (boss) return boss;
  }
  const candidates = (o.leavePartnersAce ? leaveAceChoices(v) : null) ?? (o.leavePartnersTrump ? leaveTrumpChoices(v) : null) ?? (o.noUnderTrump ? underTrumpChoices(v) : null) ?? (o.defenderNoTrumpLead ? defenderLeadChoices(v) : v.legal);
  if (candidates.length === 1) return candidates[0]!;
  const totals = new Map<string, number>(candidates.map((c) => [cardId(c), 0]));
  let worlds = 0;
  for (const hands of imaginedDeals(v, o, rng, policy)) {
    worlds++;
    const start = stateForWorld(v, hands);
    // Same world for every candidate card, so the comparison is fair.
    for (const card of candidates) {
      totals.set(cardId(card), totals.get(cardId(card))! + rollout(applyPlay(start, card), v.seat, policy, v));
    }
  }
  // Ties go to the rule bot's own choice.
  const own = policy.play(v);
  let best = candidates.some((c) => sameCard(c, own)) ? own : candidates[0]!;
  if (worlds === 0) return best;
  for (const c of candidates) if (totals.get(cardId(c))! > totals.get(cardId(best))!) best = c;
  if (o.bestOutsideLead && !isTrump(best, v.trump)) {
    const outside = outsideLeadChoices(v);
    if (outside && !outside.some((c) => sameCard(c, best))) {
      best = outside.reduce((a, c) => (totals.get(cardId(c))! > totals.get(cardId(a))! ? c : a));
    }
  }
  const lower = o.keepOutsideAce ? throwInstead(v, best) : null;
  if (lower) best = lower.reduce((a, c) => (totals.get(cardId(c))! > totals.get(cardId(a))! ? c : a));
  return best;
}
