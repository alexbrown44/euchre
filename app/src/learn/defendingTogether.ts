// "Defending with your partner": a coached hand on when to trump and when to leave it. West deals and
// picks up the 10♥. Your partner leads an outside Ace in a suit you don't have: leave it alone, then
// trump the next club, when East is winning. Tested on this exact hand by re-dealing the other cards
// (engine/experiments/partners-ace-hand.ts, hand D, 27 Dec 2026): leaving the Ace euchred them 39-40% of
// the time, trumping it with the 9♥ 32% (Regular bots) or 21% (League). In the scripted deal, League
// bots euchred West 59 times in 60 leaving it, 10 in 60 trumping it with the 9♥. The script is checked
// by app/test/coachedHands.test.ts.

import { parseCard } from '../../../engine/src/cards.ts';
import { cards, pass, play, type CoachedHand } from './coachedHand.ts';

export const DEFENDING_TOGETHER: CoachedHand = {
  id: 'defending',
  title: 'Defending with your partner',
  deal: {
    dealer: 1,
    hands: [
      cards('JH 9H AS 10S 10D'), // You
      cards('AH JD KC 10C 9S'), // West
      cards('AC 9C KS JS QH'), // Partner
      cards('QC JC AD QD QS'), // East
    ],
    kitty: cards('10H BENNY KH KD 9D'),
    upcard: parseCard('10H'),
  },
  dealtFrom: 1,
  result: { big: '+2', text: 'points to your team' },
  next: [
    { title: 'Going alone', blurb: 'Dropping your partner: the four times you can, and why it can be worth 4 points.', route: 'going-alone' },
    { title: 'Rules quiz', blurb: '10 quick questions on the cards, the calling and the scoring.', route: 'quiz/rules' },
    { title: 'Play a practice game', blurb: 'A real game to 5 against Beginner bots, with my hint on every turn.', route: 'practice' },
  ],
  lessons: [
    {
      say: 'In this hand you defend with your partner. The other side calls trumps, and you try to stop them making 3 tricks. If you do, they\'re euchred and you score 2 points.',
    },
    {
      before: [pass(2), pass(3)],
      say: 'West is the dealer for this hand, and the 10♥ is turned up. Your partner and East have passed. You\'d have only two trumps, the J♥ and 9♥, and ordering it up would give West another. Pass.',
      you: { bid: { type: 'pass' }, wrong: 'With only two trumps, you\'d be relying on your partner for most of the tricks. Pass this time.' },
    },
    {
      before: [{ seat: 1, bid: { type: 'orderUp', alone: false } }, { seat: 1, bid: { type: 'discard', card: parseCard('9S') } }],
      say: 'West picked up the 10♥ and threw a card away, so hearts are trumps. West and East are the makers. Your partner is on the dealer\'s left, so they lead first.',
    },
    {
      before: [play(2, 'AC'), play(3, 'JC')],
      say: 'Your partner leads the A♣, and East plays the J♣. You have no clubs, so you could trump it. Don\'t! Your partner\'s Ace is already winning, so you\'d be spending a trump to win a trick your side already has.\n\nWest plays after you and might trump it, but you\'d still have both your trumps for later. In our simulations of this exact hand, leaving the Ace alone euchred them about 4 times in 10. Trumping it with the 9♥ did so only 2 or 3 times in 10. Throw the 10♦: it\'s your only diamond, so you can trump that suit later.',
      you: { card: '10D', wrong: 'That\'s allowed, but your partner\'s A♣ is already winning. Keep your trumps and your spades, and throw the 10♦.' },
    },
    {
      before: [play(1, '10C')],
      review: true,
      say: 'West followed with the 10♣, so your partner\'s Ace wins. One trick to you, and you still have both trumps.',
    },
    {
      before: [play(2, '9C'), play(3, 'QC')],
      say: 'Your partner saw that you had no clubs, so they lead another: the 9♣. East plays the Q♣. This time your partner isn\'t winning, so trump it with your low one, the 9♥.',
      you: { card: '9H', wrong: 'That\'s allowed, but East is winning this trick. Trump it with your low one, the 9♥.' },
    },
    {
      before: [play(1, 'KC')],
      review: true,
      say: 'West played the K♣, and your 9♥ beats it. Same suit, two different answers: leave it when your partner is winning, trump it when they\'re not. That\'s two tricks, and you need one more.',
    },
    {
      say: 'You lead. Cash the A♠, your outside Ace. Keep the J♥ (the Right Bower), because only the Benny (the Joker) can beat it.',
      you: { card: 'AS', wrong: 'That\'s allowed, but keep the J♥ for later and cash your outside Ace: lead the A♠.' },
    },
    {
      before: [play(1, '10H'), play(2, 'JS'), play(3, 'QS')],
      review: true,
      say: 'West had no spades and trumped it with the 10♥. That\'s fine: West has spent a trump, and you still have the J♥.',
    },
    {
      before: [play(1, 'JD'), play(2, 'QH'), play(3, 'QD')],
      say: 'West leads the J♦, the Left Bower. Your partner plays the Q♥ and East the Q♦. Your J♥ is the Right Bower, so it beats the Left.',
      you: { card: 'JH', wrong: 'Play your J♥.' },
    },
    {
      review: true,
      say: 'Three tricks: West and East are euchred. Lead your last card, the 10♠.',
      you: { card: '10S', wrong: 'Lead your 10♠.' },
    },
    {
      before: [play(1, 'AH'), play(2, 'KS'), play(3, 'AD')],
      review: true,
      say: 'West wins the last trick with the A♥, but it\'s too late. You took three tricks between you, so you score 2 points.',
    },
    {
      say: 'West had a strong hand: the A♥, the Left Bower and the 10♥. You beat it by not wasting a trump on your partner\'s Ace. The rule: never trump your partner\'s winning outside Ace, unless you have only trumps left.',
    },
  ],
};
