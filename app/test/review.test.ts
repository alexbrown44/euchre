// Hand review: every turn you had is found, measured, and given a verdict.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Seat } from '../../engine/src/deal.ts';
import { botMove, clearTrick, newGame, turnOf, type TableState } from '../src/game/table.ts';
import { makeBot } from '../src/game/bots.ts';
import { checkTurn, turnsOf } from '../src/learn/review.ts';
import { hintKey } from '../src/learn/coach.ts';

function playHand(seed: number): TableState {
  let s = newGame({ target: 10, names: ['You', 'West', 'Partner', 'East'], seed });
  const bots = [0, 1, 2, 3].map((i) => makeBot('medium', seed * 10 + i));
  while (s.stage !== 'handEnd') {
    if (s.stage === 'trickEnd') s = clearTrick(s);
    else s = botMove(s, bots[turnOf(s)!]!);
  }
  return s;
}

test('hand review: your turns are found and each gets a measured verdict', () => {
  let checked = 0;
  const started = performance.now();
  for (let seed = 1; seed <= 6; seed++) {
    const s = playHand(seed);
    for (const [i, t] of turnsOf(s, 0 as Seat).entries()) {
      const d = checkTurn(t, 0 as Seat, seed * 100 + i);
      assert.ok(d.samples > 0, `${d.when}: no deals fitted`);
      assert.ok(d.options.length >= 2);
      assert.ok(d.options.some((o) => o.key === d.yourKey), `${d.when}: your choice is among the options`);
      assert.ok(d.verdict === 'costly' || d.verdict === 'guide' ? d.cost > 0 : d.cost === 0);
      // Making the guide's move is never marked costly.
      if (d.guide && d.yourKey === hintKey(d.guide)) assert.notEqual(d.verdict, 'costly');
      checked++;
    }
  }
  assert.ok(checked > 5, `only ${checked} turns checked`);
  console.log(`${checked} turns checked in ${((performance.now() - started) / 1000).toFixed(1)}s`);
});
