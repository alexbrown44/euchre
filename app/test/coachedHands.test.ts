// The coached hands ("Your first hand" the two loners and the two on defending): each scripted deal is legal from start
// to finish, and the coach's words match what happens on the table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newDeck } from '../../engine/src/deck.ts';
import { cardId, isTrump } from '../../engine/src/cards.ts';
import { makerTricks } from '../../engine/src/play.ts';
import { scoreHand } from '../../engine/src/scoring.ts';
import { tableAt } from '../src/learn/coachedHand.ts';
import { FIRST_HAND } from '../src/learn/firstHand.ts';
import { FIRST_LONER } from '../src/learn/firstLoner.ts';
import { SECOND_LONER } from '../src/learn/secondLoner.ts';
import { DEFENDING_ALONE } from '../src/learn/defendingAlone.ts';
import { DEFENDING_TOGETHER } from '../src/learn/defendingTogether.ts';

for (const hand of [FIRST_HAND, FIRST_LONER, SECOND_LONER, DEFENDING_ALONE, DEFENDING_TOGETHER]) {
  const { deal, lessons } = hand;

  test(`${hand.title}: the deal uses the 25-card pack exactly once`, () => {
    const dealt = [...deal.hands.flat(), ...deal.kitty].map(cardId).sort();
    assert.deepEqual(dealt, newDeck().map(cardId).sort());
    for (const h of deal.hands) assert.equal(h.length, 5);
    assert.equal(cardId(deal.kitty[0]!), cardId(deal.upcard));
  });

  test(`${hand.title}: every step is a legal move, asked for on your turn`, () => {
    for (let i = 0; i < lessons.length; i++) {
      const l = lessons[i]!;
      const t = tableAt(hand, i, (l.before ?? []).length); // an illegal move throws
      if (l.you) assert.equal(t.play ? t.play.turn : t.bidding.turn, 0, `lesson ${i}: it should be your turn`);
    }
  });
}

test('Your first hand ends as the coach says', () => {
  const end = tableAt(FIRST_HAND, FIRST_HAND.lessons.length, 0);
  assert.ok(end.play, 'the hand is played');
  assert.equal(end.play.turn, null, 'all 5 tricks are played');
  assert.equal(end.play.trump, 'H');
  assert.equal(end.play.contract.maker, 0);
  assert.deepEqual(end.play.tricks.map((t) => t.winner), [1, 0, 2, 2, 0]);
  assert.equal(makerTricks(end.play), 4);
  assert.deepEqual(scoreHand(end.play.contract, 4), { outcome: 'made', team: 0, points: 1 });
});

test('Your first loner ends as the coach says: all 5 tricks alone, for 4 points', () => {
  const end = tableAt(FIRST_LONER, FIRST_LONER.lessons.length, 0);
  assert.ok(end.play, 'the hand is played');
  assert.equal(end.play.turn, null, 'all 5 tricks are played');
  assert.equal(end.play.trump, 'S');
  assert.equal(end.play.contract.makerLoner, 0);
  assert.deepEqual(end.play.contract.sittingOut, [2]);
  assert.deepEqual(end.play.tricks.map((t) => t.winner), [0, 0, 0, 0, 0]);
  assert.deepEqual(scoreHand(end.play.contract, makerTricks(end.play)), { outcome: 'lonerMarch', team: 0, points: 4 });
});

test('Your second loner ends as the coach says: all 5 tricks alone, no trumps left after two rounds', () => {
  const end = tableAt(SECOND_LONER, SECOND_LONER.lessons.length, 0);
  assert.ok(end.play, 'the hand is played');
  assert.equal(end.play.trump, 'H');
  assert.equal(end.play.contract.makerLoner, 0);
  assert.equal(end.play.contract.dealerPickedUp, false);
  assert.deepEqual(end.play.tricks.map((t) => t.winner), [0, 0, 0, 0, 0]);
  assert.deepEqual(scoreHand(end.play.contract, makerTricks(end.play)), { outcome: 'lonerMarch', team: 0, points: 4 });
  // "All 8 trumps accounted for": the first two tricks took the opponents' four.
  const gone = end.play.tricks.slice(0, 2).flatMap((t) => t.plays).filter((p) => p.seat !== 0 && isTrump(p.card, 'H'));
  assert.equal(gone.length, 4);
});

test('Defending alone ends as the coach says: West euchred with 1 trick, for 4 points', () => {
  const end = tableAt(DEFENDING_ALONE, DEFENDING_ALONE.lessons.length, 0);
  assert.ok(end.play, 'the hand is played');
  assert.equal(end.play.trump, 'H');
  assert.equal(end.play.contract.maker, 1);
  assert.equal(end.play.contract.loneDefender, 0);
  assert.deepEqual(end.play.contract.sittingOut, [2]);
  assert.deepEqual(end.play.tricks.map((t) => t.winner), [1, 0, 0, 0, 0]);
  assert.deepEqual(scoreHand(end.play.contract, makerTricks(end.play)), { outcome: 'loneDefenderEuchre', team: 0, points: 4 });
});

test('Defending with your partner ends as the coach says: West euchred with 2 tricks, for 2 points', () => {
  const end = tableAt(DEFENDING_TOGETHER, DEFENDING_TOGETHER.lessons.length, 0);
  assert.ok(end.play, 'the hand is played');
  assert.equal(end.play.trump, 'H');
  assert.equal(end.play.contract.maker, 1);
  assert.deepEqual(end.play.contract.sittingOut, []);
  assert.deepEqual(end.play.tricks.map((t) => t.winner), [2, 0, 1, 0, 1]);
  assert.deepEqual(scoreHand(end.play.contract, makerTricks(end.play)), { outcome: 'euchre', team: 0, points: 2 });
});
