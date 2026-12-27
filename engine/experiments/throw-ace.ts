// Throwing off: you can't follow suit, and you don't trump. Should an outside Ace ever go while you
// hold a lower outside card? (Alex, 27 Dec 2026: a partner bot threw one on the first trick.)
//
// Hands are dealt and played by Regular bots. At each turn where the player can't follow suit and holds an
// outside Ace and a lower outside card, two throws are played out on the real cards by bots of the given
// level: the lowest outside card, and the Ace. Points are for your side, lowest minus Ace.
//   level hard: also asks the League bot what it would play, and plays out only the times it throws a card
//   that isn't its lowest (its card, against the lowest). 'hard-all' plays out every decision, Ace against lowest.
//
// Usage: node experiments/throw-ace.ts [seconds=60] [level=medium|hard|hard-all] [shard=0]
// Prints one JSON line; add shards together with experiments/outside-lead-sum.ts.

import { effectiveSuit, isTrump, plainRank, sameCard, type Card, type SuitedCard } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, partnerOf, teamOf } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay, type PlayState } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { currentWinner } from '../src/bots/knowledge.ts';
import { knownVoids } from '../src/bots/monteCarlo.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 60), MODE = process.argv[3] ?? 'medium', SHARD = Number(process.argv[4] ?? 0);
const LEVEL = MODE === 'medium' ? 'medium' : 'hard';
const score: Score = [0, 0];
const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => { const g = (groups[key] ??= [0, 0, 0]); g[0]++; g[1] += d; g[2] += d * d; };
const counts: Record<string, number> = {};
const count = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };

const regular = makeBot('medium', 1);
const rng = createRng(27_122_700 + SHARD * 7919);
const end = Date.now() + SECONDS * 1000;
let hands = 0;
for (; Date.now() < end; hands++) {
  const deal = dealHand(chooseFirstDealer(rng), rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, regular.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  const contract = contractOf(b);
  const view = (s: PlayState) => playView(s, s.turn!, score, 10, deal.upcard, b.history);
  let play = startPlay(contract, deal.dealer);
  while (play.turn !== null) {
    const v = view(play);
    const lead = v.current.plays[0];
    const outside = (v.legal.filter((c) => !isTrump(c, v.trump)) as SuitedCard[]).sort((a, c) => plainRank(a) - plainRank(c));
    const aces = outside.filter((c) => c.rank === 'A'), low = outside[0];
    const cantFollow = lead && !v.hand.some((c) => effectiveSuit(c, v.trump) === effectiveSuit(lead.card, v.trump));
    if (cantFollow && aces.length > 0 && low && low.rank !== 'A') {
      const seed = 4_100_000_000 + SHARD * 10_000_000 + hands * 20 + v.tricks.length * 4;
      const net = (card: Card) => {
        const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, seed + k));
        let s = applyPlay(play, card);
        while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(view(s)));
        const r = scoreHand(contract, makerTricks(s));
        return r.team === teamOf(v.seat) ? r.points : -r.points;
      };
      const side = teamOf(v.seat) === v.makerTeam ? 'makers' : 'defenders';
      const alone = v.makerLoner !== null ? 'against or with a loner' : v.loneDefender !== null ? 'a lone defender' : 'four players';
      const trick = `trick ${v.tricks.length + 1}`;
      const trumpLed = effectiveSuit(lead!.card, v.trump) === v.trump;
      const hasTrump = v.legal.some((c) => isTrump(c, v.trump));
      // An opponent known to be out of the Ace's suit may trump it: that Ace could be worth little.
      const opponents = ([0, 1, 2, 3] as const).filter((x) => teamOf(x) !== teamOf(v.seat) && !v.sittingOut.includes(x));
      const dead = aces.every((a) => opponents.some((x) => knownVoids(v).get(x)?.has(a.suit)));
      const ace = dead ? 'an opponent is known to be out of the Ace\'s suit' : 'nobody known to be out of the Ace\'s suit';
      const tags = [ace, `${ace} | ${alone}`, `${ace} | ${alone} | ${side}`, `${alone} | ${aces.length > 1 ? 'two or more Aces' : 'one Ace'}`, `${alone} | ${trick}`,
        'all', trick, `${alone}`, `${alone} | ${side} | ${trick}`, trumpLed ? 'trump led' : 'another suit led',
        currentWinner(v) === partnerOf(v.seat) ? 'partner winning' : 'partner not winning', hasTrump ? 'could have trumped' : 'no trumps'];
      if (MODE !== 'hard') {
        const d = net(low) - net(aces[0]!);
        for (const t of tags) add(t, d);
      } else {
        const card = makeBot('hard', seed).play(v);
        count(`decisions | ${trick}`); count('decisions'); count(`decisions | ${alone}`);
        if (isTrump(card, v.trump)) count('trumped');
        else if ((card as SuitedCard).rank === 'A') {
          count('threw the Ace'); count(`threw the Ace | ${trick}`); count(`threw the Ace | ${alone}`);
          const d = net(low) - net(card);
          for (const t of tags) add(`bot threw the Ace | ${t}`, d);
        } else if (sameCard(card, low) || plainRank(card as SuitedCard) === plainRank(low)) count('threw its lowest');
        else { count('threw a middle card'); add('bot threw a middle card', net(low) - net(card)); }
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ level: MODE, hands, counts, groups }));
