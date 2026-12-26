// When the makers lead an outside card (not a trump) after the first trick, should it be their best
// one or a low one? (Alex, 26 Dec 2026: the bots call trump, draw once or twice, then lead a weak
// outside card, such as a 9; Alex would lead the best, an Ace or similar.)
//
// Plays hands with the app's bots, dealt as the app does. At every lead by the makers' side after
// the first trick, holding two or more outside cards of different rank, it notes what the bot leads.
// Then:
//   'chosen' groups: the bot led an outside card lower than its best one. Best minus the bot's card.
//   'all' groups: every such lead where the bot went outside. Highest minus lowest, whatever it chose.
// Each is played out both ways from the same position, on the real cards, with the same bot seeds.
// Results are raw points for the makers' side. "Sure" means no higher card of that suit is unseen.
//
// Usage: node experiments/outside-lead.ts [hands=100000] [level=medium|hard] [shard=0] [repeats=1]
// Prints one JSON line; add shards together with experiments/outside-lead-sum.ts.

import { effectiveSuit, isTrump, plainRank, sameCard, type Card, type SuitedCard } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, teamOf } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay, type PlayState } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { isBoss, knowledgeOf } from '../src/bots/knowledge.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const HANDS = Number(process.argv[2] ?? 100_000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const REPEATS = Number(process.argv[5] ?? 1);
const score: Score = [0, 0];

const groups: Record<string, [n: number, sum: number, squares: number]> = {};
const add = (key: string, d: number) => {
  const g = (groups[key] ??= [0, 0, 0]);
  g[0]++; g[1] += d; g[2] += d * d;
};
const counts: Record<string, number> = {};
const count = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };

const rng = createRng(26_122_026 + SHARD * 7919);
for (let i = 0; i < HANDS; i++) {
  const seed = SHARD * 100_000_000 + i * 100;
  const agents = [0, 1, 2, 3].map((k) => makeBot(LEVEL, seed + k));
  const deal = dealHand(chooseFirstDealer(rng), rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, agents[b.turn]!.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  const contract = contractOf(b);
  const view = (s: PlayState) => playView(s, s.turn!, score, 10, deal.upcard, b.history);
  const net = (from: PlayState, card: Card, s0: number) => {
    const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, s0 + k));
    let s = applyPlay(from, card);
    while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(view(s)));
    const r = scoreHand(contract, makerTricks(s));
    return r.team === contract.makerTeam ? r.points : -r.points;
  };
  let play = startPlay(contract, deal.dealer);
  while (play.turn !== null) {
    const v = view(play);
    const card = v.legal.length === 1 ? v.legal[0]! : agents[play.turn]!.play(v);
    const lead = v.current.plays.length === 0 && v.tricks.length > 0 && teamOf(v.seat) === v.makerTeam;
    if (lead) {
      const outside = (v.legal.filter((c) => !isTrump(c, v.trump)) as SuitedCard[]).sort((a, c) => plainRank(c) - plainRank(a));
      const high = outside[0], low = outside.at(-1);
      if (high && low && plainRank(high) > plainRank(low) && !isTrump(card, v.trump)) {
        const k = knowledgeOf(v);
        const sure = outside.some((c) => isBoss(c, k, v.trump));
        const weaker = plainRank(card as SuitedCard) < plainRank(high);
        count('outside leads with a choice');
        if (weaker) count('led a weaker card than the best');
        if (high.rank === 'A') { count('held an Ace'); if (weaker) count('held an Ace and led lower'); }
        const compare = (a: Card, c: Card) => {
          let d = 0;
          for (let r = 0; r < REPEATS; r++) {
            const s0 = 3_000_000_000 + seed + v.tricks.length * 20 + r * 4;
            d += net(play, a, s0) - net(play, c, s0);
          }
          return d / REPEATS;
        };
        const alone = v.makerLoner !== null ? 'a loner' : v.loneDefender !== null ? 'a lone defender' : 'four-handed';
        const same = effectiveSuit(high, v.trump) === effectiveSuit(low, v.trump) ? 'same suit' : 'different suits';
        const held = v.hand.some((c) => isTrump(c, v.trump)) ? 'trumps left' : 'no trumps left';
        const drew = v.tricks.some((t) => teamOf(t.plays[0]!.seat) === v.makerTeam && isTrump(t.plays[0]!.card, v.trump)) ? 'had drawn trump' : 'had not drawn';
        const tag = (kind: string, d: number) => {
          add(`${kind} | every case`, d);
          add(`${kind} | ${alone}`, d);
          if (alone === 'a loner') add(`${kind} | a loner | ${sure ? 'sure' : 'not sure'}`, d);
          if (alone !== 'four-handed') return;
          add(`${kind} | 4h | ${sure ? 'a sure card' : 'no sure card'}`, d);
          add(`${kind} | 4h | ${sure ? 'sure' : 'not sure'} | best is ${high.rank}`, d);
          add(`${kind} | 4h | ${sure ? 'sure' : 'not sure'} | ${same}`, d);
          add(`${kind} | 4h | ${sure ? 'sure' : 'not sure'} | ${held}`, d);
          add(`${kind} | 4h | ${sure ? 'sure' : 'not sure'} | ${drew}`, d);
          add(`${kind} | 4h | ${sure ? 'sure' : 'not sure'} | trick ${v.tricks.length + 1}`, d);
          add(`${kind} | 4h | ${sure ? 'sure' : 'not sure'} | ${v.seat === v.maker ? 'the maker' : "the maker's partner"}`, d);
        };
        const all = compare(high, low);
        tag('all', all);
        if (weaker) tag('chosen', sameCard(card, low) ? all : compare(high, card));
      }
    }
    play = applyPlay(play, card);
  }
}
console.log(JSON.stringify({ level: LEVEL, hands: HANDS, counts, groups }));
