// The coach for the guided practice game: on your turn, what the strategy guide would do, and why.
//
// Calls come from the guide's written rules (guideChoice, the same rules the bidding quiz shows as
// "the guide's view"). Card play comes from the Medium bot with the guide's own opening lead
// (COACH_PARAMS); the reason is worked out from the cards on the table, in plain words.

import {
  cardId, cardLabel, effectiveSuit, isTrump, sameCard, SUIT_NAME, trickWinnerIndex, trumpRank, type Card,
} from '../../../engine/src/cards.ts';
import { newDeck } from '../../../engine/src/deck.ts';
import type { Seat } from '../../../engine/src/deal.ts';
import { partnerOf, teamOf } from '../../../engine/src/deal.ts';
import type { BidAction, BiddingState } from '../../../engine/src/bidding.ts';
import { legalPlays, type PlayState } from '../../../engine/src/play.ts';
import { bidView, playView, type Score } from '../../../engine/src/game.ts';
import { COACH_PARAMS, ruleBot, scoreSituation } from '../../../engine/src/bots/ruleBot.ts';
import { knownVoids } from '../../../engine/src/bots/monteCarlo.ts';
import type { TableState } from '../game/table.ts';
import { actionKey, describeHand, guideChoice, guideRule, optionLabel, type AfterCallSituation, type BankQuestion } from './bidding.ts';

export interface Hint {
  /** The suggested call, or the suggested card. */
  bid?: BidAction;
  card?: Card;
  /** "Pass", "Play the A♥", ... */
  what: string;
  /** Why, in a sentence or two. */
  why: string[];
}

const guideBot = ruleBot(COACH_PARAMS, 'Coach');

/** What the guide would do on your turn, or null when it isn't your turn. */
export function coachHint(s: TableState, me: Seat): Hint | null {
  if (s.stage === 'bidding' && s.bidding.turn === me) return bidHint(s, me);
  if (s.stage === 'playing' && s.play?.turn === me) return cardHint(s, me);
  return null;
}

/** Key for comparing your move with the hint. */
export const hintKey = (h: Hint): string => (h.card ? cardId(h.card) : h.bid ? actionKey(h.bid) : '');

function bidWords(a: BidAction, dealer: boolean, upAndDown: boolean): string {
  switch (a.type) {
    case 'pass':
      return 'Pass';
    case 'orderUp':
      if (upAndDown) return 'Call Up and Down (you play alone)';
      return `${dealer ? 'Pick it up' : 'Order it up'}${a.alone ? ', and go alone' : ''}`;
    case 'name':
      return `Name ${SUIT_NAME[a.suit].toLowerCase()}${a.alone ? ', and go alone' : ''}`;
    case 'goAlone':
      return 'Go alone';
    case 'discard':
      return `Discard the ${cardLabel(a.card)}`;
  }
}

/**
 * Playing to the score (Finding 6): when your team needs only 1 or 2 points, a plain call made with
 * your partner (or a plain euchre) already wins the game, so the guide never goes alone or defends
 * alone. Null when the score doesn't rule out loners.
 */
function noLonersReason(s: TableState, me: Seat): string | null {
  const sit = scoreSituation(s.score, s.target, me);
  if (sit !== 'weNeed1' && sit !== 'weNeed2' && sit !== 'bothNeed1') return null;
  return sit === 'weNeed2'
    ? 'You need only 2 points to win the game, and a march with your partner, or a euchre, gives you that. Going alone can’t win it any more surely; it only adds the risk of being euchred. The guide: when you need 1 or 2, never go alone.'
    : 'You need only 1 point to win the game, and any hand your team makes gives you that. Going alone can’t win it any more surely; it only adds the risk of being euchred. The guide: when you need 1 or 2, never go alone.';
}

function bidHint(s: TableState, me: Seat): Hint {
  const b = s.bidding;
  const dealer = b.deal.dealer;
  const view = bidView(b, me, s.score, s.target);
  const scoreRule = noLonersReason(s, me);

  if (b.phase === 'round1' || b.phase === 'round2') {
    const q: BankQuestion = {
      id: 'live', level: 'beginner', dealer, seat: me, phase: b.phase,
      hand: b.hands[me]!.map(cardId), upcard: cardId(b.deal.upcard),
      history: b.history.map((e) => ({ seat: e.seat, action: e.action })),
      options: [], guide: { type: 'pass' }, samples: 0,
    };
    let choice = guideChoice(q);
    const upAndDown = b.phase === 'round1' && me === partnerOf(dealer);
    const why = [...describeHand(q), `The guide: ${guideRule(q)}`];
    // Up and Down is always alone, so the score can't take the loner out of it.
    if (scoreRule && !upAndDown && (choice.type === 'orderUp' || choice.type === 'name') && choice.alone) {
      choice = { ...choice, alone: false };
      why.push(scoreRule);
    } else if (s.score[0] >= s.target - 2 || s.score[1] >= s.target - 2) {
      why.push('Near the end of a game the score can change the best call; see "Playing to the score" in the guide.');
    }
    return { bid: choice, what: bidWords(choice, me === dealer, upAndDown && choice.type !== 'pass'), why };
  }

  if (b.phase === 'bennyCall') {
    const choice = guideBot.bid(view);
    return {
      bid: choice,
      what: bidWords(choice, true, false),
      why: ['The Benny was turned up, so you must name trumps before looking at your cards. With nothing to go on, any suit is as good as another.'],
    };
  }

  if (b.phase === 'discard') {
    const choice = guideBot.bid(view);
    const card = choice.type === 'discard' ? choice.card : null;
    const why: string[] = [];
    if (card && b.trump) {
      const suit = effectiveSuit(card, b.trump);
      const sameSuit = b.hands[me]!.filter((c) => effectiveSuit(c, b.trump) === suit).length;
      why.push(sameSuit === 1
        ? `It's your only ${SUIT_NAME[suit!].toLowerCase().slice(0, -1)}, so throwing it leaves you void: if that suit is led, you can trump it.`
        : 'It\'s your weakest card.');
      why.push('The guide: never throw away a trump or an off-suit Ace.');
    }
    return { bid: choice, what: bidWords(choice, true, false), why };
  }

  // After trump is made: go alone / defend alone, or not.
  const choice = guideBot.bid(view);
  if (b.deal.upcard.kind === 'benny' && b.maker === me) {
    return {
      bid: choice,
      what: choice.type === 'pass' ? 'Keep your partner' : 'Go alone',
      why: [
        choice.type === 'pass'
          ? 'Not enough to go alone. After a blind call, go alone with 4 or 5 trumps, or 3 trumps with an off-suit Ace (or the Benny and both Bowers).'
          : 'After a blind call, go alone with 4 or 5 trumps, or 3 trumps with an off-suit Ace (or the Benny and both Bowers). This hand has it.',
        'See "The Benny turned up" in the guide.',
      ],
    };
  }
  // Everyone else after the call: the guide's written rule, as in the "Would you call?" questions.
  const q: BankQuestion = {
    id: 'live', level: 'beginner', dealer, seat: me, phase: 'afterCall', trump: b.trump!, situation: afterCallSituation(b, me),
    hand: b.hands[me]!.map(cardId), upcard: cardId(b.deal.upcard),
    history: b.history.map((e) => ({ seat: e.seat, phase: e.phase, action: e.action })),
    options: [], guide: { type: 'pass' }, samples: 0,
  };
  const advice = guideChoice(q);
  const why = [...describeHand(q), `The guide: ${guideRule(q)}`];
  if (scoreRule && advice.type === 'goAlone') {
    const keep: BidAction = { type: 'pass' };
    return { bid: keep, what: optionLabel(q, keep), why: [...why, scoreRule] };
  }
  return { bid: advice, what: optionLabel(q, advice), why };
}

/** Which going-alone decision this is, for a player with an after-call turn. */
function afterCallSituation(b: BiddingState, me: Seat): AfterCallSituation {
  const onMakers = teamOf(me) === teamOf(b.maker!);
  if (onMakers) {
    if (b.makerLoner === partnerOf(me)) {
      const upAndDown = me === b.deal.dealer && b.maker === partnerOf(me) && b.dealerPicksUp;
      return upAndDown ? 'updown' : 'takeover-loner';
    }
    return b.loneDefender !== null ? 'answer' : 'partner';
  }
  if (b.loneDefender === partnerOf(me)) return 'takeover-defence';
  return b.makerLoner !== null ? 'defend-loner' : 'defend';
}

function cardHint(s: TableState, me: Seat): Hint {
  return playHint(s.play!, me, s.score, s.target, s.bidding.deal.upcard);
}

/** The guide's card (the Medium bot's) at this point in the play, and why, in plain words. */
export function playHint(p: PlayState, me: Seat, score: Score, target: number, upcard: Card): Hint {
  const trump = p.trump;
  const legal = legalPlays(p);
  const card = guideBot.play(playView(p, me, score, target, upcard));
  const what = `Play the ${cardLabel(card)}`;
  const plays = p.current.plays;
  const led = plays.length ? effectiveSuit(plays[0]!.card, trump) : null;
  const makers = teamOf(me) === p.contract.makerTeam;
  const why: string[] = [];

  // Trumps you can't see: not yet played and not in your hand.
  const seen = [...p.tricks.flatMap((t) => t.plays.map((x) => x.card)), ...plays.map((x) => x.card), ...p.hands[me]!];
  const unseenTrumps = newDeck().filter((c) => isTrump(c, trump) && !seen.some((x) => sameCard(x, c)));
  const topTrumpLeft = isTrump(card, trump) && unseenTrumps.every((c) => trumpRank(c, trump) < trumpRank(card, trump));

  if (legal.length === 1) {
    why.push(led && effectiveSuit(card, trump) === led ? 'It\'s your only card in the suit led, and you must follow suit.' : 'It\'s the only card you can play.');
    return { card, what, why };
  }

  if (!led) {
    const firstLead = p.tricks.length === 0;
    const heldTrumps = legal.filter((c) => isTrump(c, trump));
    if (isTrump(card, trump)) {
      if (!makers || heldTrumps.length === legal.length) why.push(heldTrumps.length === legal.length ? 'You only have trumps left, so you must lead one.' : 'Leading a trump here takes out the makers\' trumps.');
      else if (unseenTrumps.length === 0) why.push('Nobody else can have a trump left, so every trump you hold is a sure trick. Lead them before you go outside: each one makes the others throw a card away, and they may throw the one that would have beaten your outside card.');
      else if (topTrumpLeft) why.push(`Your team made trumps, so draw out the defenders' trumps. The ${cardLabel(card)} is the highest trump still out, so it can't be beaten.`);
      else if (firstLead && heldTrumps.length > 1) why.push('Your team made trumps, so lead a trump to draw out the defenders\' trumps. Without the top trump, a low one ("going fishing") does as well as your highest, and keeps your high trumps for later.');
      else why.push('Your team made trumps, so lead a trump to draw out the defenders\' trumps.');
      if (firstLead && makers && legal.some((c) => c.kind === 'suited' && c.rank === 'A' && !isTrump(c, trump))) why.push('Keep your off-suit Ace for later: once the trumps are drawn, nobody can trump it.');
    } else if (card.kind === 'suited' && card.rank === 'A') {
      why.push(`Cash your Ace of ${SUIT_NAME[card.suit].toLowerCase()} while it can still win, before someone runs out of that suit and trumps it.`);
    } else {
      why.push('Lead a low card in another suit and keep your winners for later.');
    }
    return { card, what, why };
  }

  const winningNow = plays[trickWinnerIndex(plays.map((x) => x.card), trump)]!.seat;
  const partnerWinning = winningNow === partnerOf(me);
  const wouldWin = trickWinnerIndex([...plays.map((x) => x.card), card], trump) === plays.length;
  const ledName = SUIT_NAME[led].toLowerCase();

  // Winning with a small trump while holding a bigger one (Finding 27): say why the bigger one is kept.
  const bigger = wouldWin && isTrump(card, trump)
    ? legal.filter((c) => isTrump(c, trump) && trumpRank(c, trump) > trumpRank(card, trump)).sort((a, b) => trumpRank(b, trump) - trumpRank(a, trump))
    : [];
  const last = plays.length === p.active.length - 1;
  // Opponents still to play who haven't already shown they're out of trumps.
  const outOfTrumps = knownVoids(playView(p, me, score, target, upcard));
  const threats = p.active.filter((x) => teamOf(x) !== teamOf(me) && !plays.some((y) => y.seat === x) && !outOfTrumps.get(x)?.has(trump));
  const enough = last || topTrumpLeft || threats.length === 0;
  const best = bigger[0];
  const saved = best && !enough && unseenTrumps.every((c) => trumpRank(c, trump) < trumpRank(best, trump)) ? best : null;
  const named = (c: Card) => (c.kind === 'benny' ? 'Benny (the Joker)' : cardLabel(c));

  if (effectiveSuit(card, trump) === led) {
    if (wouldWin) why.push(partnerWinning && last ? 'Every card you can play beats your partner\'s, so play the lowest.' : partnerWinning ? 'Take the trick: an opponent still to play could beat your partner\'s card.' : saved ? 'Try to win this trick.' : 'You can win this trick, so take it.');
    else if (partnerWinning) why.push('Your partner is winning the trick: let it go, and keep your better cards.');
    else why.push(`You must follow suit with a ${ledName.slice(0, -1)}, and you can't win this one, so play your lowest.`);
  } else if (isTrump(card, trump)) {
    why.push(`You have no ${ledName}, so you may trump in.${wouldWin && !saved ? ' A trump wins the trick.' : ''}`);
  } else {
    why.push(partnerWinning
      ? `You have no ${ledName} and your partner is winning: throw away a card you don't need.`
      : `You have no ${ledName} and can't win this trick: throw away your least useful card.`);
  }
  if (saved) why.push(`Use the ${cardLabel(card)}, and keep the ${named(saved)}. An opponent still to play might beat the ${cardLabel(card)}, but nobody can beat the ${saved.kind === 'benny' ? 'Benny' : cardLabel(saved)}: it wins whichever trick you play it on. This way you have a chance of winning both.`);
  else if (best && enough) why.push(`${last && partnerWinning ? '' : last ? `You're last to play, so the ${cardLabel(card)} is enough to win. ` : `Nobody left to play can beat the ${cardLabel(card)}. `}Keep the ${named(best)} for a later trick.`);
  return { card, what, why };
}
