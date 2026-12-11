// "Your record": games are kept, calls are checked against the League bot, and the sums add up.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { applyBid, applyCard, clearTrick, newGame, nextHand, turnOf, type TableState } from '../src/game/table.ts';
import { makeBot, type Difficulty } from '../src/game/bots.ts';
import { bidView, playView } from '../../engine/src/game.ts';
import { classify, clearRecord, finishGame, loadGames, noteDecision, noteHand, summarize, type GameLine } from '../src/record/record.ts';

// A stand-in for the browser's storage.
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
};
beforeEach(() => store.clear());

/** Play a game with "you" (seat 0) played by a bot of the given level, recording as the app does. */
function playRecorded(you: Difficulty, seed: number, target = 10): TableState {
  const bots = [0, 1, 2, 3].map((i) => makeBot(i === 0 ? you : 'medium', seed * 10 + i));
  let s = newGame({ target, names: ['You', 'West', 'Partner', 'East'], seed });
  for (let steps = 0; s.stage !== 'gameOver'; steps++) {
    assert.ok(steps < 20000, 'game should finish');
    if (s.stage === 'trickEnd') s = clearTrick(s);
    else if (s.stage === 'handEnd') {
      noteHand(seed, s);
      s = nextHand(s);
    } else {
      const seat = turnOf(s)!;
      if (s.stage === 'bidding') {
        const a = bots[seat]!.bid(bidView(s.bidding, seat, s.score, s.target));
        if (seat === 0) noteDecision(seed, s, a);
        s = applyBid(s, a);
      } else {
        s = applyCard(s, bots[seat]!.play(playView(s.play!, seat, s.score, s.target, s.bidding.deal.upcard, s.bidding.history)));
      }
    }
  }
  finishGame(seed, s, you);
  return s;
}

test('how a call can differ from the League bot\'s', () => {
  const pass = { type: 'pass' } as const;
  assert.equal(classify('round1', pass, pass, false), null);
  assert.equal(classify('round1', pass, { type: 'orderUp', alone: false }, false), 'passedCall');
  assert.equal(classify('round1', { type: 'orderUp', alone: false }, pass, false), 'weakCall');
  assert.equal(classify('round1', { type: 'orderUp', alone: false }, { type: 'orderUp', alone: true }, false), 'missedLoner');
  assert.equal(classify('round2', { type: 'name', suit: 'H', alone: true }, { type: 'name', suit: 'H', alone: false }, false), 'riskyLoner');
  assert.equal(classify('round2', { type: 'name', suit: 'H', alone: false }, { type: 'name', suit: 'D', alone: false }, false), 'otherSuit');
  assert.equal(classify('afterCall', pass, { type: 'goAlone' }, true), 'missedLoner');
  assert.equal(classify('afterCall', pass, { type: 'goAlone' }, false), 'missedDefendAlone');
  assert.equal(classify('afterCall', { type: 'goAlone' }, pass, false), 'riskyDefendAlone');
  assert.equal(classify('afterCall', { type: 'goAlone' }, { type: 'goAlone' }, true), null);
});

test('a finished game is kept once, with a line for every hand', () => {
  const s = playRecorded('easy', 3);
  finishGame(3, s, 'easy'); // the end-of-game screen showing again doesn't add it twice
  const games = loadGames();
  assert.equal(games.length, 1);
  const g = games[0]!;
  assert.equal(g.won, s.winner === 0);
  assert.deepEqual(g.score, [s.score[0], s.score[1]]);
  assert.equal(g.hands.length, s.handNumber);
  assert.equal(g.hands.reduce((a, h) => a + Math.max(0, h.points), 0), s.score[0]);
  assert.equal(-g.hands.reduce((a, h) => a + Math.min(0, h.points), 0), s.score[1]);
  assert.ok(g.checked > 0);
  for (const d of g.diffs) {
    assert.notEqual(d.you, d.bot);
    assert.equal(d.cards.length, 5);
    assert.notEqual(d.result, null);
  }
});

test('calling like the League bot (Regular calls the same way) never differs', () => {
  for (const seed of [1, 2, 3]) playRecorded('medium', seed);
  const sum = summarize(loadGames());
  assert.ok(sum.checked > 20);
  assert.equal(sum.agreed, sum.checked);
  assert.equal(sum.kinds.length, 0);
});

test('Beginner calls differ from the League bot\'s, and the sums add up', () => {
  for (const seed of [4, 5, 6, 7]) playRecorded('easy', seed);
  const games = loadGames();
  const sum = summarize(games);
  assert.equal(sum.games, 4);
  assert.ok(sum.kinds.length > 0);
  assert.equal(sum.kinds.reduce((a, k) => a + k.count, 0), sum.checked - sum.agreed);
  const hands = games.reduce((a, g) => a + g.hands.length, 0);
  assert.equal(sum.rates.callTrump.of, hands);
  assert.ok(sum.bestStreak >= sum.streak);
});

test('two games under way at once keep their own records', () => {
  const a = newGame({ target: 10, names: ['You', 'West', 'Partner', 'East'], seed: 11 });
  noteDecision(11, a, { type: 'pass' });
  playRecorded('medium', 12);
  const after = loadGames();
  assert.equal(after.length, 1);
  assert.equal(after[0]!.id, 12);
});

test('streaks and clearing', () => {
  const g = (won: boolean): GameLine => ({ id: Math.random(), date: '', level: 'medium', target: 10, score: [0, 0], won, hands: [], checked: 0, diffs: [] });
  const sum = summarize([g(true), g(true), g(true), g(false), g(true)]);
  assert.equal(sum.bestStreak, 3);
  assert.equal(sum.streak, 1);
  playRecorded('medium', 1);
  clearRecord();
  assert.equal(loadGames().length, 0);
});
