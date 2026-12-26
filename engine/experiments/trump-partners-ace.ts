// Partner's outside Ace is winning the trick, and you're out of that suit. Should you ever trump it?
// (Alex, 26 Dec 2026: never, unless you hold only trumps.) Finding 8 tested this for any card that
// can't be beaten in its suit; this isolates the Ace.
//
// Hands are dealt and played by Regular bots. At each such decision (holding a trump and another
// card) both choices are played out on the real cards, with the bots of the given
// level: the lowest trump that would win, against the lowest other card. Points are for your side,
// let it go minus trump it. Also counts how often each level's bot trumps the Ace.
//
// Usage: node experiments/trump-partners-ace.ts [hands=100000] [level=medium|hard] [shard=0]
// Prints one JSON line; add shards together with experiments/outside-lead-sum.ts.

import { effectiveSuit, isTrump, plainRank, trumpRank, type Card, type SuitedCard } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, partnerOf, teamOf } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay, type PlayState } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { currentWinner, playersAfterMe } from '../src/bots/knowledge.ts';
import { knownVoids } from '../src/bots/monteCarlo.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const HANDS = Number(process.argv[2] ?? 100_000);
const LEVEL = (process.argv[3] ?? 'medium') as 'medium' | 'hard';
const SHARD = Number(process.argv[4] ?? 0);
const score: Score = [0, 0];
const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => {
  const g = (groups[key] ??= [0, 0, 0]);
  g[0]++; g[1] += d; g[2] += d * d;
};
const counts: Record<string, number> = {};
const count = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };

const regular = makeBot('medium', 1);
const rng = createRng(27_122_026 + SHARD * 7919);
for (let i = 0; i < HANDS; i++) {
  const deal = dealHand(chooseFirstDealer(rng), rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, regular.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  const contract = contractOf(b);
  const view = (s: PlayState) => playView(s, s.turn!, score, 10, deal.upcard, b.history);
  let play = startPlay(contract, deal.dealer);
  while (play.turn !== null) {
    const v = view(play);
    const partner = v.current.plays.find((p) => p.seat === partnerOf(v.seat))?.card;
    const trumps = v.legal.filter((c) => isTrump(c, v.trump)).sort((a, c) => trumpRank(a, v.trump) - trumpRank(c, v.trump));
    const others = (v.legal.filter((c) => !isTrump(c, v.trump)) as SuitedCard[]).sort((a, c) => plainRank(a) - plainRank(c));
    if (partner?.kind === 'suited' && partner.rank === 'A' && !isTrump(partner, v.trump) && currentWinner(v) === partnerOf(v.seat)
      && trumps.length > 0 && others.length > 0) {
      const seed = 4_000_000_000 + SHARD * 100_000_000 + i * 100 + v.tricks.length * 10;
      const net = (card: Card) => {
        const bots = [0, 1, 2, 3].map((k) => makeBot(LEVEL, seed + k));
        let s = applyPlay(play, card);
        while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(view(s)));
        const r = scoreHand(contract, makerTricks(s));
        return r.team === teamOf(v.seat) ? r.points : -r.points;
      };
      const d = net(others[0]!) - net(trumps[0]!);
      const side = teamOf(v.seat) === v.makerTeam ? 'makers' : 'defenders';
      const last = playersAfterMe(v) === 0;
      const led = effectiveSuit(v.current.plays[0]!.card, v.trump)!;
      const next = ((v.seat + 1) % 4) as 0 | 1 | 2 | 3;
      const where = last ? 'last to play' : knownVoids(v).get(next)?.has(led) ? 'opponent to play, known to be out of the suit' : 'opponent to play';
      const alone = v.makerLoner !== null ? 'against a loner' : v.loneDefender !== null ? 'against a lone defender' : null;
      if (alone) add(alone, d);
      else {
      add('all', d);
      add(`${side}`, d);
      add(`${side} | ${where}`, d);
      add(`${side} | ${where} | trick ${v.tricks.length + 1}`, d);
      add(`${side} | ${where} | ${trumps.length >= 2 ? '2+ trumps' : '1 trump'}`, d);
      }
      count('decisions');
      if (isTrump(makeBot(LEVEL, seed).play(v), v.trump)) {
        count('the bot trumped it');
        add('when the bot trumped it', d);
        add(`when the bot trumped it | ${side} | ${where}`, d);
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ level: LEVEL, hands: HANDS, counts, groups }));
