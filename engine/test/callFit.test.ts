import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/rng.ts';
import { bidView, playView } from '../src/game.ts';
import { dealHand, teamOf, type Seat } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, startPlay } from '../src/play.ts';
import { DEFAULT_PARAMS, ruleBot, lastTrumpToLead } from '../src/bots/ruleBot.ts';
import { callsFitter } from '../src/bots/callFit.ts';
import { bossTrumpToLead, defenderLeadChoices, fitStats, leaveAceChoices, leaveTrumpChoices, throwInstead, underTrumpChoices, monteCarloBot, outsideLeadChoices } from '../src/bots/monteCarlo.ts';
import { cardId, isTrump, trumpRank, type Card } from '../src/cards.ts';
import { highestUnseenTrump, knowledgeOf, wouldWinNow } from '../src/bots/knowledge.ts';
import { playGame } from '../src/game.ts';

test('the real deal always fits the calls that were made', () => {
  const bot = ruleBot(DEFAULT_PARAMS);
  const rng = createRng(7);
  let checks = 0;
  for (let h = 0; h < 400; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, bot.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const fits = callsFitter(v, bot);
      assert.ok(fits, 'a view with calls gets a check');
      // The hidden hands as they really are (players sitting out hold nothing in play).
      const hands = p.hands.map((x, s) => (p.active.includes(s as Seat) ? [...x] : []));
      // A dealer's hidden discard is guessed, so the real deal fits when the guess is right.
      let fitted = false;
      for (let t = 0; t < 300 && !fitted; t++) fitted = fits(hands, rng);
      assert.ok(fitted, `hand ${h}: the real deal should fit the calls`);
      checks++;
      p = applyPlay(p, bot.play(v));
    }
  }
  assert.ok(checks > 1000);
});

test('a view without calls gets no check', () => {
  const bot = ruleBot(DEFAULT_PARAMS);
  const rng = createRng(3);
  const deal = dealHand(0, rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, bot.bid(bidView(b, b.turn, [0, 0], 10)));
  if (b.phase !== 'done') return;
  const p = startPlay(contractOf(b), deal.dealer);
  assert.equal(callsFitter(playView(p, p.turn!, [0, 0], 10, deal.upcard), bot), null);
});

test('the call-fitting Hard bot plays whole games, and mostly finds deals that fit', () => {
  fitStats.fitted = 0; fitStats.fellBack = 0;
  const a = monteCarloBot({ worlds: 20, seed: 1, fitCalls: true }, 'Fit');
  const b = ruleBot(DEFAULT_PARAMS);
  for (let g = 0; g < 4; g++) playGame({ agents: [a, b, a, b], target: 10, rng: createRng(g) });
  assert.ok(fitStats.fitted > 0);
  assert.ok(fitStats.fitted > fitStats.fellBack * 4, `fitted ${fitStats.fitted}, fell back ${fitStats.fellBack}`);
});

test('with bossTrumpLead, a maker on lead always leads the best trump still out', () => {
  const rule = monteCarloBot({ worlds: 8, params: DEFAULT_PARAMS, seed: 3, fitCalls: true, bossTrumpLead: true });
  const rng = createRng(11);
  let applied = 0;
  for (let h = 0; h < 300; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, rule.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const card = rule.play(v);
      const boss = bossTrumpToLead(v);
      if (boss) {
        applied++;
        assert.equal(cardId(card), cardId(boss));
      }
      p = applyPlay(p, card);
    }
  }
  assert.ok(applied > 50);
});

test('with defenderNoTrumpLead, a defender never opens with a trump while holding another suit', () => {
  const rule = monteCarloBot({ worlds: 8, params: DEFAULT_PARAMS, seed: 5, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true });
  const rng = createRng(21);
  let applied = 0;
  for (let h = 0; h < 300; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, rule.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    const p = startPlay(contractOf(b), deal.dealer);
    const v = playView(p, p.turn!, [0, 0], 10, deal.upcard, b.history);
    const card = rule.play(v);
    if (teamOf(v.seat) !== v.makerTeam && v.makerLoner === null && v.loneDefender === null && v.legal.some((c) => !isTrump(c, v.trump))) {
      applied++;
      assert.ok(!isTrump(card, v.trump), 'a defender led a trump');
      assert.ok(defenderLeadChoices(v).some((c) => cardId(c) === cardId(card)));
    }
  }
  assert.ok(applied > 50, `only ${applied} defenders' opening leads`);
});

test('with bestOutsideLead, makers going outside lead an Ace they hold, and a loner leads their best', () => {
  const params = { ...DEFAULT_PARAMS, lonerBestOutside: true };
  const league = monteCarloBot({ worlds: 4, params, seed: 5, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true, bestOutsideLead: true });
  for (const [bot, hands] of [[league, 500], [ruleBot(params), 5000]] as const) {
    const rng = createRng(31);
    let aces = 0, loners = 0;
    for (let h = 0; h < hands; h++) {
      const deal = dealHand((h % 4) as Seat, rng);
      let b = startBidding(deal);
      while (b.turn !== null) b = applyBidAction(b, bot.bid(bidView(b, b.turn, [0, 0], 10)));
      if (b.phase !== 'done') continue;
      let p = startPlay(contractOf(b), deal.dealer);
      while (p.turn !== null) {
        const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
        const card = bot.play(v);
        const choices = outsideLeadChoices(v);
        if (choices && !isTrump(card, v.trump)) {
          if (v.makerLoner === v.seat) loners++;
          else aces++;
          assert.ok(choices.some((c) => cardId(c) === cardId(card)), `${bot.name} led ${cardId(card)}`);
        }
        p = applyPlay(p, card);
      }
    }
    assert.ok(aces > 50 && loners > 10, `${aces} Aces, ${loners} loners`);
  }
});

test("with leavePartnersAce, a bot doesn't trump its partner's winning outside Ace", () => {
  const rule = monteCarloBot({ worlds: 4, params: DEFAULT_PARAMS, seed: 5, fitCalls: true, leavePartnersAce: true });
  const rng = createRng(41);
  let applied = 0;
  for (let h = 0; h < 600; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, rule.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const card = rule.play(v);
      if (leaveAceChoices(v)) {
        applied++;
        assert.ok(!isTrump(card, v.trump), "trumped partner's Ace");
      }
      p = applyPlay(p, card);
    }
  }
  assert.ok(applied > 50, `only ${applied} chances`);
});

test("with leavePartnersTrump, a bot throws an outside card on a trick its partner has trumped, and is always last there", () => {
  const rule = monteCarloBot({ worlds: 4, params: DEFAULT_PARAMS, seed: 5, fitCalls: true, leavePartnersTrump: true });
  const rng = createRng(47);
  let applied = 0;
  for (let h = 0; h < 600; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, rule.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const card = rule.play(v);
      if (leaveTrumpChoices(v)) {
        applied++;
        assert.equal(v.current.plays.length + 1, 4 - v.sittingOut.length, 'somebody was still to play');
        assert.ok(!isTrump(card, v.trump), "used a trump on partner's trump");
      }
      p = applyPlay(p, card);
    }
  }
  assert.ok(applied > 50, `only ${applied} chances`);
});

test("with noUnderTrump, a bot never throws a trump too low to win an opponent's trumped trick while it holds an outside card", () => {
  const make = (rule: boolean) => monteCarloBot({ worlds: 4, params: DEFAULT_PARAMS, seed: 8, fitCalls: true, leavePartnersTrump: true, noUnderTrump: rule });
  const without = make(false), rule = make(true);
  const rng = createRng(53);
  let applied = 0, threwBefore = 0, wentOver = 0;
  for (let h = 0; h < 600; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, rule.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const card = rule.play(v);
      if (underTrumpChoices(v)) {
        applied++;
        const under = (c: Card) => isTrump(c, v.trump) && !wouldWinNow(v, c);
        assert.ok(!under(card), 'threw a trump too low to win');
        if (isTrump(card, v.trump)) wentOver++;
        if (under(without.play(v))) threwBefore++;
      }
      p = applyPlay(p, card);
    }
  }
  assert.ok(applied > 50, `only ${applied} chances`);
  assert.ok(threwBefore > 0, 'the bot without the rule never did it, so this shows nothing');
  assert.ok(wentOver > 0, 'never went over the opponent when it could');
});

test('with keepOutsideAce, a bot never throws an outside Ace while it holds a lower outside card', () => {
  const make = (keep: boolean) => monteCarloBot({ worlds: 4, params: DEFAULT_PARAMS, seed: 6, fitCalls: true, keepOutsideAce: keep });
  const without = make(false), rule = make(true);
  const rng = createRng(43);
  let threwBefore = 0;
  for (let h = 0; h < 600; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, rule.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      if (throwInstead(v, without.play(v))) threwBefore++;
      const card = rule.play(v);
      assert.equal(throwInstead(v, card), null, 'threw an Ace with a lower card in hand');
      p = applyPlay(p, card);
    }
  }
  assert.ok(threwBefore > 20, `only ${threwBefore} chances`);
});

test('with lastTrumpsFirst, makers lead their last trumps before going outside once nobody else has one', () => {
  const calls = ruleBot(DEFAULT_PARAMS);
  const bots = [
    [ruleBot(DEFAULT_PARAMS), ruleBot({ ...DEFAULT_PARAMS, lastTrumpsFirst: false })],
    [monteCarloBot({ worlds: 2, params: DEFAULT_PARAMS, seed: 7, lastTrumpsFirst: true }), monteCarloBot({ worlds: 2, params: DEFAULT_PARAMS, seed: 7 })],
  ] as const;
  const rng = createRng(44);
  let chances = 0;
  const changed = [0, 0];
  for (let h = 0; h < 20_000; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, calls.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const last = lastTrumpToLead(v);
      if (last) {
        chances++;
        bots.forEach(([rule, without], i) => {
          assert.deepEqual(rule.play(v), last);
          if (JSON.stringify(without.play(v)) !== JSON.stringify(last)) changed[i]!++;
        });
      }
      p = applyPlay(p, calls.play(v));
    }
  }
  assert.ok(chances > 40 && changed[0]! > 20 && changed[1]! > 0, `chances ${chances}, changed ${changed}`);
});

test('with cheapTrump, bots don\'t win with an unbeatable trump, or a bigger one than needed (Finding 27)', () => {
  const calls = ruleBot(DEFAULT_PARAMS);
  const make = (cheapTrump: 'best' | undefined) => [
    ruleBot({ ...DEFAULT_PARAMS, cheapTrump }),
    monteCarloBot({ worlds: 2, params: DEFAULT_PARAMS, seed: 8, cheapTrump }),
  ];
  const rule = make('best'), without = make(undefined);
  const rng = createRng(45);
  let kept = 0;
  const changed = [0, 0];
  for (let h = 0; h < 1500; h++) {
    const deal = dealHand((h % 4) as Seat, rng);
    let b = startBidding(deal);
    while (b.turn !== null) b = applyBidAction(b, calls.bid(bidView(b, b.turn, [0, 0], 10)));
    if (b.phase !== 'done') continue;
    let p = startPlay(contractOf(b), deal.dealer);
    while (p.turn !== null) {
      const v = playView(p, p.turn, [0, 0], 10, deal.upcard, b.history);
      const rank = (c: Card) => trumpRank(c, v.trump);
      const wins = v.current.plays.length === 0 ? [] : v.legal.filter((c) => isTrump(c, v.trump) && wouldWinNow(v, c)).sort((x, y) => rank(x) - rank(y));
      if (wins.length >= 2) {
        const top = highestUnseenTrump(knowledgeOf(v), v.trump);
        const sure = v.hand.filter((c) => isTrump(c, v.trump) && rank(c) > top).length;
        const mustBeLow = (c: Card) => rank(wins[0]!) > top || v.current.plays.length === p.active.length - 1 || (rank(c) > top && sure < 3);
        rule.forEach((bot, i) => {
          const c = bot.play(v), old = without[i]!.play(v);
          if (wins.includes(c) && mustBeLow(c)) assert.deepEqual(c, wins[0]);
          if (wins.includes(c) && rank(c) > top && c !== wins[0]) kept++;
          if (JSON.stringify(c) !== JSON.stringify(old)) changed[i]!++;
        });
      }
      p = applyPlay(p, calls.play(v));
    }
  }
  assert.ok(changed[0]! > 50 && changed[1]! > 10, `changed ${changed}, kept ${kept}`);
});
