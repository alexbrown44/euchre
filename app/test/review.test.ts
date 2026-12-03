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

test('hand review: needing 1 point, only 1 point counts, so going alone never looks better', () => {
  let checked = 0;
  for (let seed = 1; seed <= 400 && checked < 3; seed++) {
    const s0 = playHand(seed);
    const s = { ...s0, score: [9, 4] as const, summary: s0.summary && { ...s0.summary, scoreBefore: [9, 4] as const } };
    for (const [i, t] of turnsOf(s, 0 as Seat).entries()) {
      if (t.kind !== 'bid') continue;
      const d = checkTurn(t, 0 as Seat, seed * 100 + i);
      const alone = d.options.filter((o) => o.key.endsWith('-alone'));
      if (alone.length === 0) continue;
      checked++;
      assert.ok(d.capped);
      for (const o of [...d.options]) assert.ok(o.mean <= 1 + 1e-9, `${o.label}: ${o.mean}`);
      for (const a of alone) {
        const partner = d.options.find((o) => o.key === a.key.replace(/-alone$/, ''))!;
        assert.ok(a.mean <= partner.mean + 1e-9, `${a.label} ${a.mean} beats ${partner.label} ${partner.mean}`);
      }
    }
  }
  assert.ok(checked >= 3, `only ${checked} turns with a loner option`);
});
