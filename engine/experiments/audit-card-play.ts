// Audit: does a bot's card play follow the strategy guide's card-play rules (sections 5 and 6)?
//
// Plays random hands with four copies of the bot and, at every card, checks each guide rule that
// applies. Reports how often each rule applied and how often the bot broke it, with an example.
// The coach in the practice game and the hand review's "guide's move" use the Medium bot
// (DEFAULT_PARAMS), so this shows where their advice and the written guide part ways.
//
// Usage: node experiments/audit-card-play.ts [hands=20000] [bot=medium|coach|easy|hard] [seed=1]

import { cardLabel, effectiveSuit, isTrump, trumpRank, type Card } from '../src/cards.ts';
import { dealHand, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { bidView, playView, type Agent, type PlayView } from '../src/game.ts';
import { applyPlay, startPlay } from '../src/play.ts';
import { COACH_PARAMS, DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';
import { highestUnseenTrump, isBoss, knowledgeOf, partnerIsWinning, playersAfterMe, unseenTrumpCount, wouldWinNow } from '../src/bots/knowledge.ts';

const HANDS = Number(process.argv[2] ?? 20_000);
const BOT = process.argv[3] ?? 'medium';
const SEED = Number(process.argv[4] ?? 1);
const SCORE = [0, 0] as const;

const make = (): Agent =>
  BOT === 'hard' ? monteCarloBot({ worlds: 40, params: DEFAULT_PARAMS, seed: SEED }, 'Hard')
  : BOT === 'coach' ? ruleBot(COACH_PARAMS, 'Coach')
  : BOT === 'easy' ? ruleBot({ ...DEFAULT_PARAMS, cardPlay: 'basic', lonerPlay: false }, 'Easy')
  : ruleBot(DEFAULT_PARAMS, 'Medium');
const agents = [make(), make(), make(), make()];

interface Rule { applied: number; broken: number; example?: string }
const rules = new Map<string, Rule>();
function check(name: string, ok: boolean, describe: () => string): void {
  const r = rules.get(name) ?? { applied: 0, broken: 0 };
  r.applied++;
  if (!ok) {
    r.broken++;
    r.example ??= describe();
  }
  rules.set(name, r);
}

const isAce = (c: Card) => c.kind === 'suited' && c.rank === 'A' && true;
const show = (cs: readonly Card[]) => cs.map(cardLabel).join(' ');

function audit(v: PlayView, card: Card): void {
  if (v.legal.length === 1) return;
  const k = knowledgeOf(v);
  const t = v.trump;
  const onMakers = teamOf(v.seat) === v.makerTeam;
  const trumps = v.legal.filter((c) => isTrump(c, t));
  const off = v.legal.filter((c) => !isTrump(c, t));
  const lead = v.current.plays.length === 0;
  const first = v.tricks.length === 0;
  const played = isTrump(card, t) ? 'a trump' : isAce(card) ? 'an off-suit Ace' : 'an off-suit card';
  const ctx = () => `hand ${show(v.hand)}, trumps ${t}, trick ${v.tricks.length + 1}${lead ? '' : `, on the table ${show(v.current.plays.map((p) => p.card))}`}: played ${cardLabel(card)} (${played})`;
  const loner = v.makerLoner !== null;
  const loneDef = v.loneDefender !== null;
  const trumpsOut = unseenTrumpCount(k, t) > 0;
  const topTrump = trumps.length > 0 && Math.max(...trumps.map((c) => trumpRank(c, t))) > highestUnseenTrump(k, t);

  if (lead) {
    if (onMakers && loner && v.makerLoner === v.seat) {
      if (trumps.length && trumpsOut) check('6. Loner: draw with your highest trump while trumps are out', isTrump(card, t) && trumpRank(card, t) === Math.max(...trumps.map((c) => trumpRank(c, t))), ctx);
      else if (off.some(isAce)) check('6. Loner, trumps drawn: cash your off-suit Ace', isAce(card), ctx);
      return;
    }
    if (onMakers && loneDef && !loner) {
      if (off.length) {
        const exception = trumps.length === 1 && topTrump;
        if (!exception) check('6. Makers vs a lone defender: lead off-suit, don\'t draw', !isTrump(card, t), ctx);
        else check('6. Makers vs a lone defender, one trump and it\'s the top: cash it', isTrump(card, t), ctx);
      }
      return;
    }
    if (!onMakers && loner) {
      if (off.length) check('6. Defending against a loner: lead off-suit, never trump', !isTrump(card, t), ctx);
      return;
    }
    if (!onMakers && loneDef && v.loneDefender === v.seat) {
      if (off.length) check('6. Lone defender: lead an off-suit Ace, else low off-suit; not trump', !isTrump(card, t) && (isAce(card) || !off.some(isAce)), ctx);
      return;
    }
    if (onMakers) {
      if (first && trumps.length && trumpsOut) {
        if (topTrump) check('5. Makers\' opening lead: holding the top trump, draw with it', isTrump(card, t) && trumpRank(card, t) > highestUnseenTrump(k, t), ctx);
        else if (off.length) check('5. Makers\' opening lead: don\'t open with an off-suit Ace (draw or go fishing)', isTrump(card, t), ctx);
        if (v.seat !== v.maker && off.length) check('5. Maker\'s partner on lead: lead trump', isTrump(card, t), ctx);
      } else if (!first && trumps.length && trumpsOut) {
        if (topTrump) check('5. Later leads, makers holding the top trump: keep drawing with it', isTrump(card, t) && trumpRank(card, t) > highestUnseenTrump(k, t), ctx);
        else if (off.length) check('5. Later leads, makers without the top trump: don\'t lead a trump that can be beaten', !isTrump(card, t), ctx);
      }
      return;
    }
    // Defenders.
    if (off.length) {
      const bossOff = off.filter((c) => isBoss(c, k, t));
      if (first) check('5. Defenders\' opening lead: an off-suit Ace if you have one, else low off-suit; not trump', !isTrump(card, t) && (isAce(card) || !off.some(isAce)), ctx);
      else check('5. Later leads, defenders: cash an off-suit winner, else low off-suit; not trump', !isTrump(card, t) && (bossOff.length === 0 || isBoss(card, k, t)), ctx);
    }
    return;
  }

  // Following.
  const led = effectiveSuit(v.current.plays[0]!.card, t);
  const canFollow = v.legal.some((c) => effectiveSuit(c, t) === led);
  const winners = v.legal.filter((c) => wouldWinNow(v, c));
  if (partnerIsWinning(v)) {
    const partnerCard = v.current.plays.find((p) => p.seat === partnerOf(v.seat))!.card;
    const safe = playersAfterMe(v) === 0 || isBoss(partnerCard, k, t);
    if (safe) check('5. Let it go: partner\'s card can\'t be beaten', !wouldWinNow(v, card) || winners.length === v.legal.length, ctx);
    else if (winners.some((c) => isBoss(c, k, t))) check('5. Take it: an opponent still to play could beat partner (and you can make it safe)', wouldWinNow(v, card), ctx);
    return;
  }
  if (!canFollow && trumps.length && winners.some((c) => isTrump(c, t))) {
    const name = loner && !onMakers ? '6. Defending a loner: always trump in when the loner is winning' : '5. Trump in when you can\'t follow and an opponent is winning';
    check(name, isTrump(card, t) && wouldWinNow(v, card), ctx);
  }
}

const rng = createRng(SEED);
let played = 0;
for (let i = 0; i < HANDS; i++) {
  const deal = dealHand((i % 4) as Seat, rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, agents[b.turn]!.bid(bidView(b, b.turn, SCORE, 10)));
  if (b.phase !== 'done') continue;
  played++;
  let p = startPlay(contractOf(b), deal.dealer);
  while (p.turn !== null) {
    const v = playView(p, p.turn, SCORE, 10, deal.upcard);
    const card = agents[p.turn]!.play(v);
    audit(v, card);
    p = applyPlay(p, card);
  }
}

console.log(`# Card-play audit: ${BOT} bot, ${played.toLocaleString()} hands played (seed ${SEED})\n`);
console.log('| Guide rule | Times it applied | Broken | % broken |\n|---|---:|---:|---:|');
for (const [name, r] of [...rules.entries()].sort()) console.log(`| ${name} | ${r.applied.toLocaleString()} | ${r.broken.toLocaleString()} | ${((100 * r.broken) / r.applied).toFixed(1)}% |`);
console.log('\nExamples of each rule broken:\n');
for (const [name, r] of [...rules.entries()].sort()) if (r.example) console.log(`- **${name}:** ${r.example}`);
