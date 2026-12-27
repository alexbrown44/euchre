// Learn mode: quiz content and links stay valid when the guide or the rules page change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guideToHtml } from '../src/learn/guideHtml.ts';
import { RULES_QUESTIONS } from '../src/learn/rulesQuiz.ts';
import { actionKey, bestOption, grade, guideChoice, guideHeading, type BankQuestion } from '../src/learn/bidding.ts';
import type { Seat } from '../../engine/src/deal.ts';
import { cardId, parseCard } from '../../engine/src/cards.ts';
import { legalPlays } from '../../engine/src/play.ts';
import { contractText, gradePlay, toState, TOPIC_IDS, topicHeading, type PlayQuestion } from '../src/learn/play.ts';
import { playHint } from '../src/learn/coach.ts';
import { bidTopic, playTopic, rankTopics, rulesTopic, topicInfo, TOPICS } from '../src/learn/topics.ts';

const guide = guideToHtml(readFileSync(new URL('../../STRATEGY_GUIDE.md', import.meta.url), 'utf8'));
const headingTexts = new Set(guide.headings.map((h) => h.text.replace(/\s*\(F\d+(?:, F\d+)*\)\s*$/, '').toLowerCase()));

test('every guide section a bidding answer links to exists in the guide', () => {
  const opt = (action: BankQuestion['guide'], mean: number) => ({ action, mean, margin: 0 });
  for (const phase of ['round1', 'round2'] as const) {
    for (let seat = 0; seat < 4; seat++) {
      for (const alone of [false, true]) {
        const call = phase === 'round1' ? { type: 'orderUp' as const, alone } : { type: 'name' as const, suit: 'H' as const, alone };
        const q: BankQuestion = {
          id: 't', level: 'seasoned', dealer: 0, seat: seat as Seat, phase, hand: [], upcard: '9S', history: [],
          options: [opt({ type: 'pass' }, 0), opt(call, 1)], guide: { type: 'pass' }, samples: 1,
        };
        const h = guideHeading(q);
        assert.ok(headingTexts.has(h.toLowerCase()), `missing guide heading: "${h}"`);
      }
    }
  }
});

test('the guide has the one-page card the Learn page links to', () => {
  assert.ok(guide.headings.some((h) => h.id === 'the-one-page-card'));
});

test('rules quiz: unique ids, four different options, and sections that exist on the rules page', () => {
  const rulesPage = readFileSync(new URL('../src/ui/Rules.tsx', import.meta.url), 'utf8');
  const ids = new Set<string>();
  for (const q of RULES_QUESTIONS) {
    assert.ok(!ids.has(q.id), `duplicate id ${q.id}`);
    ids.add(q.id);
    assert.equal(new Set(q.options).size, 4, `question ${q.id} needs 4 different options`);
    assert.ok(rulesPage.includes(`id="${q.section}"`), `question ${q.id}: no section ${q.section} on the rules page`);
  }
  assert.ok(RULES_QUESTIONS.length >= 30);
});

test('bidding answers: the best is right, close calls are fine, clear losers are wrong', () => {
  const q: BankQuestion = {
    id: 't', level: 'seasoned', dealer: 0, seat: 1, phase: 'round1', hand: [], upcard: '9S', history: [], guide: { type: 'pass' }, samples: 300,
    options: [
      { action: { type: 'pass' }, mean: 0.1, margin: 0.1 },
      { action: { type: 'orderUp', alone: false }, mean: 0.6, margin: 0 },
      { action: { type: 'orderUp', alone: true }, mean: 0.57, margin: 0.08 },
    ],
  };
  assert.equal(actionKey(bestOption(q).action), 'orderUp');
  assert.equal(grade(q, 'orderUp'), 'best');
  assert.equal(grade(q, 'orderUp-alone'), 'fine');
  assert.equal(grade(q, 'pass'), 'wrong');
});

test('the bidding bank, once built, has valid questions at both levels', () => {
  const bank = JSON.parse(readFileSync(new URL('../src/learn/data/bidding-bank.json', import.meta.url), 'utf8')) as BankQuestion[];
  if (bank.length === 0) return;
  for (const q of bank) {
    assert.equal(q.hand.length, 5);
    assert.ok(q.options.length >= 2);
    assert.ok(q.options.some((o) => grade(q, actionKey(o.action)) === 'wrong'), `${q.id}: every option is right`);
  }
  assert.ok(bank.some((q) => q.level === 'beginner'));
  assert.ok(bank.some((q) => q.level === 'seasoned'));
});

test("the guide's choice follows the guide's written rules", () => {
  const spot = (seatFromDealer: number, phase: 'round1' | 'round2', hand: string[], upcard: string): BankQuestion => ({
    id: 't', level: 'seasoned', dealer: 0, seat: (seatFromDealer % 4) as Seat, phase, hand, upcard, history: [], guide: { type: 'pass' }, samples: 0, options: [],
  });
  const k = (q: BankQuestion) => actionKey(guideChoice(q));
  // Left of dealer: pass with 3 trumps; Benny + Right + Left pass; 4 with two top trumps alone.
  assert.equal(k(spot(1, 'round1', ['JS', 'AS', 'KS', 'AH', '9D'], '9S')), 'pass');
  assert.equal(k(spot(1, 'round1', ['BENNY', 'JS', 'JC', '9H', '9D'], '9S')), 'pass');
  assert.equal(k(spot(1, 'round1', ['JS', 'JC', 'KS', 'QS', '9D'], '9S')), 'orderUp-alone');
  // Right of dealer: Benny + Right + Left alone.
  assert.equal(k(spot(3, 'round1', ['BENNY', 'JS', 'JC', '9H', '9D'], '9S')), 'orderUp-alone');
  // Dealer's partner (Finding 20): Up and Down with 4 trumps, or 3 and an off-suit Ace; pass with 3 and no Ace.
  assert.equal(k(spot(2, 'round1', ['JS', 'AS', 'KS', 'QS', '9D'], '9S')), 'orderUp-alone');
  assert.equal(k(spot(2, 'round1', ['JS', 'AS', 'KS', 'AH', '9D'], '9S')), 'orderUp-alone');
  assert.equal(k(spot(2, 'round1', ['JS', 'AS', 'KS', 'KH', '9D'], '9S')), 'pass');
  // Round two alone (Finding 20): 3 trumps with two top trumps and an off-suit Ace; 4 with a top trump; not 4 with none.
  assert.equal(k(spot(1, 'round2', ['JC', 'JS', '9C', 'AH', '9D'], '9H')), 'name-C-alone');
  assert.equal(k(spot(1, 'round2', ['JC', 'JS', '9C', 'KH', '9D'], '9H')), 'name-C');
  assert.equal(k(spot(1, 'round2', ['JC', 'AC', 'QC', '9C', '9D'], '9H')), 'name-C-alone');
  assert.equal(k(spot(1, 'round2', ['AC', 'KC', 'QC', '9C', '9D'], '9H')), 'name-C');
  // Dealer: 3 trumps pick up; Right + 1 picks up unless three outside suits; 3 trumps (2 big) + outside Ace alone.
  assert.equal(k(spot(0, 'round1', ['QS', '10S', '9H', 'KH', 'QD'], '9S')), 'orderUp');
  assert.equal(k(spot(0, 'round1', ['JS', '9H', 'KH', 'QD', 'KD'], '9S')), 'orderUp');
  assert.equal(k(spot(0, 'round1', ['JS', '9H', 'QD', 'KC', '10H'], '9S')), 'pass');
  assert.equal(k(spot(0, 'round1', ['JS', 'AS', 'AH', '9D', '10D'], '9S')), 'orderUp-alone');
  // Round two, left of dealer: next with 2 and an off-suit Ace; opposite colour needs a top trump.
  assert.equal(k(spot(1, 'round2', ['AC', 'QC', 'AH', '9D', '10D'], '9S')), 'name-C');
  assert.equal(k(spot(1, 'round2', ['AH', 'KH', 'QH', '9D', '10C'], '9S')), 'pass');
  // Dealer, last: pass with 2 trumps.
  assert.equal(k(spot(0, 'round2', ['AC', 'QC', 'KH', '9D', '10D'], '9S')), 'pass');
});

test('Benny go-alone questions: valid hands, the guide\'s rule, and a wrong answer in each', () => {
  const benny = JSON.parse(readFileSync(new URL('../src/learn/data/benny-bank.json', import.meta.url), 'utf8')) as BankQuestion[];
  assert.ok(benny.length >= 10);
  for (const q of benny) {
    assert.equal(q.phase, 'bennyAlone');
    assert.equal(q.hand.length, 5);
    assert.ok(q.hand.includes('BENNY'), `${q.id}: you hold the Benny`);
    assert.ok(q.discard && !q.hand.includes(q.discard), `${q.id}: the discard is not in your hand`);
    assert.equal(actionKey(q.guide), actionKey(guideChoice(q)), q.id);
    assert.ok(q.options.some((o) => grade(q, actionKey(o.action)) === 'wrong'), `${q.id}: every option is right`);
    assert.ok(headingTexts.has(guideHeading(q).toLowerCase()));
  }
  assert.ok(benny.some((q) => q.level === 'beginner') && benny.some((q) => q.level === 'seasoned'));
});

test('the bank records the written guide\'s choice', () => {
  const bank = JSON.parse(readFileSync(new URL('../src/learn/data/bidding-bank.json', import.meta.url), 'utf8')) as BankQuestion[];
  for (const q of bank) assert.equal(actionKey(q.guide), actionKey(guideChoice(q)), q.id);
});

test('card-play puzzles: legal options, the guide\'s card, a guide section, and a wrong answer in each', () => {
  const puzzles = JSON.parse(readFileSync(new URL('../src/learn/data/play-bank.json', import.meta.url), 'utf8')) as PlayQuestion[];
  assert.ok(puzzles.length >= 20);
  for (const q of puzzles) {
    const s = toState(q);
    const legal = legalPlays(s).map(cardId).sort();
    assert.deepEqual(q.options.map((o) => o.card).sort(), legal, `${q.id}: the options are the legal cards`);
    assert.equal(cardId(playHint(s, q.seat, [0, 0], 10, parseCard(q.upcard)).card!), q.guide, `${q.id}: the coach plays the guide's card`);
    assert.ok(q.options.some((o) => gradePlay(q, o.card) === 'wrong'), `${q.id}: every card is right`);
    assert.ok(headingTexts.has(topicHeading(q).toLowerCase()), `${q.id}: missing guide heading "${topicHeading(q)}"`);
    assert.ok(TOPIC_IDS.includes(q.topic), q.topic);
    assert.ok(contractText(q).length > 0);
  }
  assert.ok(puzzles.some((q) => q.level === 'beginner') && puzzles.some((q) => q.level === 'seasoned'));
});

test('weak spots: every question and puzzle has a known topic, and topic guide links exist', () => {
  const bids = [
    ...(JSON.parse(readFileSync(new URL('../src/learn/data/bidding-bank.json', import.meta.url), 'utf8')) as BankQuestion[]),
    ...(JSON.parse(readFileSync(new URL('../src/learn/data/benny-bank.json', import.meta.url), 'utf8')) as BankQuestion[]),
  ];
  const plays = JSON.parse(readFileSync(new URL('../src/learn/data/play-bank.json', import.meta.url), 'utf8')) as PlayQuestion[];
  for (const q of bids) assert.ok(topicInfo(bidTopic(q)), `${q.id}: ${bidTopic(q)}`);
  for (const q of plays) assert.ok(topicInfo(playTopic(q)), `${q.id}: ${playTopic(q)}`);
  for (const q of RULES_QUESTIONS) assert.ok(topicInfo(rulesTopic(q)), q.id);
  for (const t of TOPICS) if (t.guide) assert.ok(headingTexts.has(t.guide.toLowerCase()), `missing guide heading "${t.guide}"`);
});

test('weak spots: weakest topics first, and too few answers left out', () => {
  const ranked = rankTopics({
    'bid:r1-left': { right: 9, total: 10 },
    'play:trump-in': { right: 2, total: 5 },
    'play:let-it-go': { right: 1, total: 2 },
    'rules:r-score': { right: 3, total: 4 },
  });
  assert.deepEqual(ranked.map((r) => r.topic.key), ['play:trump-in', 'rules:r-score', 'bid:r1-left']);
});

test('defending alone (Finding 23): 3 trumps need two top trumps, or one and an outside Ace; against a loner, two', () => {
  const says = (situation: 'defend' | 'defend-loner', hand: string[]) => actionKey(guideChoice({
    id: 't', level: 'seasoned', dealer: 0, seat: 2, phase: 'afterCall', trump: 'H', situation, hand, upcard: '9C',
    history: [{ seat: 1, phase: 'round2', action: { type: 'name', suit: 'H', alone: situation === 'defend-loner' } }],
    guide: { type: 'pass' }, samples: 0, options: [],
  } as BankQuestion));
  const cases: [string, string, string][] = [
    ['JH AH 9H KS 10S', 'pass', 'pass'], // one top trump, no outside Ace
    ['JH AH 9H AS 10S', 'goAlone', 'pass'], // one, and an outside Ace
    ['JH JD 9H KS 10S', 'goAlone', 'goAlone'], // two top trumps
    ['AH KH 9H AS AC', 'pass', 'pass'], // no top trump
    ['JH KH 10H 9H 10S', 'goAlone', 'goAlone'], // 4 trumps with a top trump
    ['BENNY JH AS AC KD', 'pass', 'pass'], // only 2 trumps
  ];
  for (const [hand, two, loner] of cases) {
    assert.equal(says('defend', hand.split(' ')), two, `${hand} against two makers`);
    assert.equal(says('defend-loner', hand.split(' ')), loner, `${hand} against a loner`);
  }
});

test('the after-call bank records the written guide\'s choice', () => {
  const bank = JSON.parse(readFileSync(new URL('../src/learn/data/after-call-bank.json', import.meta.url), 'utf8')) as BankQuestion[];
  for (const q of bank) assert.equal(actionKey(q.guide), actionKey(guideChoice(q)), q.id);
});

test('round two with 2 trumps (Finding 25): the dealing team names with the Right Bower', () => {
  const says = (role: 'partner' | 'dealer', hand: string) => actionKey(guideChoice({
    id: 't', level: 'seasoned', dealer: 0, seat: role === 'dealer' ? 0 : 2, phase: 'round2', hand: hand.split(' '), upcard: '9S',
    history: [], guide: { type: 'pass' }, samples: 0, options: [],
  } as BankQuestion));
  const cases: [string, string, string][] = [ // spades turned down: clubs is next, hearts and diamonds the opposite colour
    ['JH 9H AC KS 10S', 'name-H', 'name-H'], // Right + 1 in the opposite colour, with an Ace
    ['JH 9H KC KS 10S', 'pass', 'pass'], // no Ace
    ['JH 9H AC KS 10D', 'name-H', 'pass'], // one Ace, outside cards in three suits
    ['JH 9H AC AS 10D', 'name-H', 'name-H'], // two Aces, three suits
    ['JC 9C KH QH 10D', 'pass', 'name-C'], // Right + 1 in next, no Ace: only the dealer
    ['JD 9H AC KS 10S', 'pass', 'pass'], // the Left Bower isn't enough
    ['BENNY 9H AC KS 10S', 'pass', 'pass'], // nor is the Benny
  ];
  for (const [hand, partner, dealer] of cases) {
    assert.equal(says('partner', hand), partner, `${hand}, dealer's partner`);
    assert.equal(says('dealer', hand), dealer, `${hand}, dealer`);
  }
});
