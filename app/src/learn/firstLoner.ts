// "Your first loner": a coached hand on going alone. You deal and pick up the A♠, for the league
// rule's loner: three big trumps and one outside suit with its Ace. Tested on this exact hand by
// re-dealing the other cards (engine/experiments/loner-hand.ts, 27 Dec 2026): alone +3.3 points a
// hand, against +1.7 with a partner; all five tricks 78-79% of the time, or 30-37% if the A♥ is led
// before drawing trumps. The script is checked by app/test/coachedHands.test.ts.

import { parseCard } from '../../../engine/src/cards.ts';
import { cards, pass, play, type CoachedHand } from './coachedHand.ts';

export const FIRST_LONER: CoachedHand = {
  id: 'first-loner',
  title: 'Your first loner: as the dealer',
  deal: {
    dealer: 0,
    hands: [
      cards('BENNY JS AH KH 9D'), // You
      cards('AD QD KS 9S 10H'), // West
      cards('QS KC 10C JD 9H'), // Partner
      cards('JC KD 10D QH QC'), // East
    ],
    kitty: cards('AS 10S AC 9C JH'),
    upcard: parseCard('AS'),
  },
  dealtFrom: 1,
  result: { big: '+4', text: 'points to your team' },
  next: [
    { title: 'Your second loner: not the dealer', blurb: 'Name a suit and go alone with the five cards you were dealt.', route: 'second-loner' },
    { title: 'Would you call?', blurb: 'Real hands: order it up, name a suit, pass, or go alone?', route: 'quiz/bidding-beginner' },
    { title: 'Play a practice game', blurb: 'A real game to 5 against Beginner bots, with my hint on every turn.', route: 'practice' },
    { title: 'More on loners', blurb: 'The strategy guide: which hands to play alone, and how to play them.', route: 'guide/6-loner-hands' },
  ],
  lessons: [
    {
      say: 'This hand shows you how to go alone when you\'re the dealer: you\'ll drop your partner and play both opponents by yourself. Why do it? Win all five tricks with your partner and you score 2 points. Win all five alone and you score 4.',
    },
    {
      before: [pass(1), pass(2), pass(3)],
      say: 'You\'re the dealer for this hand, so you speak last. The A♠ is turned up, and everyone has passed. If you pick it up, spades are trumps.',
    },
    {
      say: 'Count what you\'d have. The Benny (the Joker) is the highest card. The J♠ is the Right Bower, the next highest. Add the A♠ and that\'s three big trumps. You also hold the A♥ and K♥.',
    },
    {
      say: 'With three big trumps, and an Ace in your only other suit, go alone. You\'d have hearts and one stray diamond, and you\'re about to throw a card away.\n\nIn our simulations of this exact hand, going alone won all five tricks nearly 8 times in 10, and was euchred less than 2 times in 100. It scored about 3.3 points on average, against 1.7 with a partner.\n\nBeing the dealer helps: you add the A♠ to your hand and throw away your worst card. The other players must go alone with the five cards they were dealt.',
      you: { bid: { type: 'orderUp', alone: true }, wrong: 'That\'s allowed, but this hand is strong enough to play by yourself. Pick it up, alone.' },
    },
    {
      say: 'Your partner lays their cards face down and sits out. You\'ve picked up the A♠, so throw one card away. Choose the 9♦: it\'s your weakest card, and your only diamond. Without it, you can trump a diamond if one is led.',
      you: { bid: { type: 'discard', card: parseCard('9D') }, wrong: 'That\'s allowed, but keep your trumps and your two high hearts. Throw the 9♦.' },
    },
    {
      before: [play(1, 'AD'), play(3, '10D')],
      say: 'West is on your left, so West leads: the A♦. East follows with the 10♦. This is why you threw the 9♦. If you\'d kept it, you\'d have to follow suit, and you\'d lose this trick and your chance of 4 points. Instead, you can trump it. You\'re last to play, so your lowest trump is enough: the A♠.',
      you: { card: 'AS', wrong: 'That\'s allowed, but win this trick with your lowest trump, the A♠, and save the rest.' },
    },
    {
      review: true,
      say: 'One trick to you, and now you lead. Draw trumps: lead your highest, the Benny, and anyone with a trump must play one. (The J♠ would do the same job, because you hold the only card that beats it.)\n\nIt\'s tempting to lead the A♥ while you\'re ahead. But if either opponent has no hearts, they can trump it. In our simulations, leading it now won all five tricks only about 1 time in 3.',
      you: { card: 'BENNY', wrong: 'That\'s allowed, but draw trumps with your highest: lead the Benny.' },
    },
    {
      before: [play(1, '9S'), play(3, 'JC')],
      review: true,
      say: 'West played the 9♠. East played the J♣, which is the Left Bower, so it counts as a spade. That was the highest trump they could have held.',
    },
    {
      say: 'Draw again. Nothing left can beat your J♠.',
      you: { card: 'JS', wrong: 'That\'s allowed, but draw trumps once more first: lead the J♠.' },
    },
    {
      before: [play(1, 'KS'), play(3, 'QH')],
      review: true,
      say: 'West played the K♠, but East threw a heart, so East has no trumps left. There are 8 trumps in all, and you\'ve now seen 6. The Q♠ and 10♠ are missing: they could be with West, in your partner\'s hand or in the kitty. You can\'t tell, and you have no trumps left to draw them with.',
    },
    {
      say: 'So now lead the A♥. It\'s the highest heart, and only a trump can beat it.',
      you: { card: 'AH', wrong: 'That\'s allowed, but lead your highest heart first: the A♥.' },
    },
    {
      before: [play(1, '10H'), play(3, 'QC')],
      review: true,
      say: 'It wins: four tricks to you. The K♥ is now the highest heart left. Lead it, and hope West\'s last card isn\'t a trump.',
      you: { card: 'KH', wrong: 'Lead your K♥.' },
    },
    {
      before: [play(1, 'QD'), play(3, 'KD')],
      review: true,
      say: 'West had the Q♦. All five tricks, on your own: 4 points.',
    },
    {
      say: 'If West had held one of those missing trumps, you\'d have scored 1 point, the same as with a partner. That\'s why a strong hand is worth playing alone: there\'s a lot to gain and little to lose.',
    },
  ],
};
