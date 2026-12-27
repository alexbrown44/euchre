// "Defending alone": a coached hand on dropping your partner when the other side has called. You deal,
// everyone passes round one, and West names hearts. You hold three trumps (one a top trump) and two
// outside Aces. Tested on this exact hand by re-dealing the other cards
// (engine/experiments/defend-alone-hand.ts, hand J, 27 Dec 2026): alone +3.1 to +3.3 points a hand,
// against +1.7 with a partner; the makers euchred 82-86% of the time alone, 91% with a partner. At trick
// 3, leading the J♥ euchred them in all 6,600 re-deals; the A♠ first, 88-96%. The script is checked by app/test/coachedHands.test.ts.

import { parseCard } from '../../../engine/src/cards.ts';
import { cards, pass, play, type CoachedHand } from './coachedHand.ts';

export const DEFENDING_ALONE: CoachedHand = {
  id: 'defending-alone',
  title: 'Defending alone',
  deal: {
    dealer: 0,
    hands: [
      cards('JH AH 9H AS AD'), // You
      cards('BENNY KH 10H QD QS'), // West
      cards('KD QC KC JD KS'), // Partner
      cards('10S 10C 9D 10D QH'), // East
    ],
    kitty: cards('9C 9S JS JC AC'),
    upcard: parseCard('9C'),
  },
  dealtFrom: 1,
  result: { big: '+4', text: 'points to your team' },
  next: [
    { title: 'Would you call?', blurb: 'Real hands: order it up, name a suit, pass, or go alone?', route: 'quiz/bidding-beginner' },
    { title: 'Play a practice game', blurb: 'A real game to 5 against Beginner bots, with my hint on every turn.', route: 'practice' },
    { title: 'More on loners', blurb: 'The strategy guide: which hands to play alone, and how to play them.', route: 'guide/6-loner-hands' },
  ],
  lessons: [
    {
      say: 'You can also go alone when the other side calls trumps. You drop your partner and defend by yourself. Euchre the makers with your partner and you score 2 points. Euchre them alone and you score 4.',
    },
    {
      before: [pass(1), pass(2), pass(3)],
      say: 'You\'re the dealer for this hand, and the 9♣ is turned up. Everyone has passed, and you have no clubs. Pass.',
      you: { bid: { type: 'pass' }, wrong: 'With clubs as trumps, you\'d have only the 9♣ itself. Pass this time.' },
    },
    {
      before: [{ seat: 1, bid: { type: 'name', suit: 'H', alone: false } }, pass(2), pass(3)],
      say: 'In round two, West named hearts. West and East are now the makers, so they need at least 3 tricks. Your partner and East passed. You haven\'t spoken since the call, so you may still go alone.',
    },
    {
      say: 'Look at what you hold in hearts: the J♥ (the Right Bower), the A♥ and the 9♥. That\'s three trumps, and only the Benny (the Joker) beats your J♥. You also have two outside Aces, the A♠ and A♦.',
    },
    {
      say: 'Defend alone with three trumps if two of them are top trumps (the Benny or a Bower), or if one is and you have an outside Ace. You have the J♥ and two outside Aces.\n\nYou don\'t need all five tricks: three will euchre them. In our simulations of this exact hand, defending alone did that more than 8 times in 10. A partner made it about 9 in 10, but for only 2 points. Drop your partner.',
      you: { bid: { type: 'goAlone' }, wrong: 'That\'s allowed, but with your partner a euchre scores only 2 points. This hand is strong enough to defend alone for 4.' },
    },
    {
      before: [play(1, 'BENNY'), play(3, 'QH')],
      say: 'West leads the Benny, and East follows with the Q♥. Nothing beats the Benny, so don\'t waste a good card on it: play your lowest trump, the 9♥.',
      you: { card: '9H', wrong: 'That\'s allowed, but the Benny wins this trick anyway. Play your lowest trump, the 9♥.' },
    },
    {
      review: true,
      say: 'You lost that trick, but the Benny is gone. Your J♥ is now the highest trump left, so it\'s certain to win a trick.',
    },
    {
      before: [play(1, 'QD'), play(3, '9D')],
      say: 'West leads the Q♦ and East plays the 9♦. You must follow suit, and your A♦ wins.',
      you: { card: 'AD', wrong: 'Play your A♦.' },
    },
    {
      review: true,
      say: 'One trick each. You need two more, and you hold the J♥, A♥ and A♠. Lead the J♥ now: nothing left can beat it, and it makes anyone with a trump play one, so there are fewer left to trump your A♠.\n\nYou could cash the A♠ first, but one of them might be out of spades and trump it. In our simulations from this point, leading the J♥ euchred them every time. Leading the A♠ first did it about 9 times in 10.',
      you: { card: 'JH', wrong: 'That\'s allowed, but lead the card that can\'t be beaten: the J♥.' },
    },
    {
      before: [play(1, '10H'), play(3, '10C')],
      review: true,
      say: 'West played the 10♥, but East threw a club, so East has no trumps left. That\'s two tricks to you, and you need one more.',
    },
    {
      say: 'Now lead the A♠. It\'s the highest spade, so only a trump can beat it, and only West can have one.',
      you: { card: 'AS', wrong: 'That would work here too, but lead the A♠ now.' },
    },
    {
      before: [play(1, 'QS'), play(3, '10S')],
      review: true,
      say: 'Three tricks: West and East are euchred. Your last card is the A♥, and only the J♦, the Left Bower, could beat it.',
      you: { card: 'AH', wrong: 'Lead your A♥.' },
    },
    {
      before: [play(1, 'KH'), play(3, '10D')],
      review: true,
      say: 'West had the K♥, so you win that one too. Four tricks, on your own: 4 points.',
    },
    {
      say: 'West had a fair hand to call on, with the Benny and two more trumps. Defending alone isn\'t only for perfect hands: you just need three tricks. If they\'d made their 3, they\'d have scored 1 point, the same as if you\'d kept your partner.',
    },
  ],
};
