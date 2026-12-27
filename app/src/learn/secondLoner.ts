// "Your second loner": a coached hand on going alone when you're not the dealer, to go with "Your
// first loner". Everyone passes round one, and you name hearts alone with four trumps. Tested on this
// exact hand by re-dealing the other cards (engine/experiments/loner-hand-nondealer.ts, hand A,
// 27 Dec 2026): alone +3.7 points a hand, against +1.9 with a partner; all five tricks 91% of the time
// either way, or 67-70% if the A♠ is led before drawing trumps. The script is checked by
// app/test/coachedHands.test.ts.

import { parseCard } from '../../../engine/src/cards.ts';
import { cards, pass, play, type CoachedHand } from './coachedHand.ts';

export const SECOND_LONER: CoachedHand = {
  id: 'second-loner',
  title: 'Your second loner: not the dealer',
  deal: {
    dealer: 3,
    hands: [
      cards('BENNY JH QH 9H AS'), // You
      cards('KH 10H KS 9D JC'), // West
      cards('KD AC 10S 9C QS'), // Partner
      cards('JD AH KC QD 9S'), // East
    ],
    kitty: cards('QC 10C AD JS 10D'),
    upcard: parseCard('QC'),
  },
  dealtFrom: 1,
  result: { big: '+4', text: 'points to your team' },
  next: [
    { title: 'Defending alone', blurb: 'The other side calls trumps: drop your partner and euchre them by yourself, for 4 points.', route: 'defending-alone' },
    { title: 'Would you call?', blurb: 'Real hands: order it up, name a suit, pass, or go alone?', route: 'quiz/bidding-beginner' },
    { title: 'Play a practice game', blurb: 'A real game to 5 against Beginner bots, with my hint on every turn.', route: 'practice' },
    { title: 'More on loners', blurb: 'The strategy guide: which hands to play alone, and how to play them.', route: 'guide/6-loner-hands' },
  ],
  lessons: [
    {
      say: 'In this hand you go alone when you\'re not the dealer. You don\'t pick up a card or throw one away, so the five cards you\'re dealt have to do the job.',
    },
    {
      say: 'East is the dealer for this hand, and the Q♣ is turned up. You\'re on the dealer\'s left, so you speak first. You have no clubs, and ordering it up would give East a trump. Pass.',
      you: { bid: { type: 'pass' }, wrong: 'With clubs as trumps, the Benny would be your only trump. Pass this time.' },
    },
    {
      before: [pass(1), pass(2), pass(3)],
      say: 'Everyone passed, so clubs can\'t be trumps now. In round two you may name another suit, and you speak first again.',
    },
    {
      say: 'Look at hearts. You\'d have the Benny (the Joker), the J♥ (the Right Bower), the Q♥ and the 9♥: four trumps, including the two highest. You also hold the A♠.',
    },
    {
      say: 'In round two, go alone with four trumps if one of them is the Benny or a Bower. With three trumps, you need two of those and an Ace in another suit. You have more than enough, so name hearts, alone.\n\nIn our simulations of this exact hand, your team won all five tricks about 9 times in 10, with or without your partner. So you may as well go alone: all five score 4 points instead of 2.',
      you: { bid: { type: 'name', suit: 'H', alone: true }, wrong: 'That\'s allowed, but hearts gives you four trumps, enough to play by yourself. Name hearts, alone.' },
    },
    {
      before: [pass(1), pass(2), pass(3)],
      say: 'Your partner sits out, and you lead first. Draw trumps with your highest, the Benny.\n\nYou could cash the A♠ first, but an opponent with no spades could trump it. In our simulations, that won all five tricks about 7 times in 10, instead of 9.',
      you: { card: 'BENNY', wrong: 'That\'s allowed, but draw trumps with your highest: lead the Benny.' },
    },
    {
      before: [play(1, '10H'), play(3, 'AH')],
      review: true,
      say: 'West played the 10♥ and East the A♥. Count the trumps: there are 8 in all. You were dealt 4, and 2 more have just gone. That leaves 2: the K♥ and the J♦, which is the Left Bower.',
    },
    {
      say: 'Draw again. The J♥ beats both of them.',
      you: { card: 'JH', wrong: 'That\'s allowed, but draw trumps again with your highest: lead the J♥.' },
    },
    {
      before: [play(1, 'KH'), play(3, 'JD')],
      review: true,
      say: 'West played the K♥ and East the J♦. That\'s all 8 trumps accounted for: nobody else has one left.',
    },
    {
      say: 'Now the A♠ is safe. It\'s the highest spade, and nobody can trump it.',
      you: { card: 'AS', wrong: 'That would win too, as nobody else has a trump left. Here, lead the A♠.' },
    },
    {
      before: [play(1, 'KS'), play(3, '9S')],
      review: true,
      say: 'Three tricks to you, and your last two cards are both trumps. Lead the Q♥.',
      you: { card: 'QH', wrong: 'That would win too, as nobody else has a trump left. Here, lead the Q♥.' },
    },
    {
      before: [play(1, '9D'), play(3, 'QD')],
      review: true,
      say: 'One more: the 9♥. It\'s your lowest card, but it\'s the only trump left.',
      you: { card: '9H', wrong: 'Lead your 9♥.' },
    },
    {
      before: [play(1, 'JC'), play(3, 'KC')],
      review: true,
      say: 'All five tricks, on your own: 4 points.',
    },
    {
      say: 'In your first loner, you couldn\'t tell whether a trump was still out. Here you counted all 8, so you knew the rest were yours. Counting trumps is worth the effort whenever you go alone.',
    },
  ],
};
