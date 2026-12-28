// Winning a trick with a bigger trump than needed (Alex, 28 Dec 2026: the League bot sometimes does, then
// loses the next trick). Whenever a player could win the trick as it stands with two or more different trumps,
// ask the bot which card it plays. If it's a trump that wins, but not the lowest that would, play the hand out
// on the real cards by League bots both ways. Points are for your side, lowest winning trump minus the bot's card.
//
// Hands are dealt, called and played up to that point by Regular bots (League bots make the same calls).
//   level hard | medium: whose choice is examined. hard-all: play out lowest against highest every time, whatever
//   the bot would choose. medium: Regular's choice, played out by the new League bots. league-new: the League bot with cheapTrump 'best', for itself and the players it imagines.
//
// The app's bots have followed the rule since Finding 27, so 'hard' and 'medium' now show what's left of it.
//
// Usage: node experiments/over-trump.ts [seconds=60] [level=hard|medium|hard-all] [shard=0]
// Prints one JSON line; add shards together with experiments/outside-lead-sum.ts.

import { cardLabel, isTrump, sameCard, trumpRank, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay, type PlayState } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { knowledgeOf, partnerIsWinning, wouldWinNow } from '../src/bots/knowledge.ts';
import { knownVoids, monteCarloBot } from '../src/bots/monteCarlo.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 60), MODE = process.argv[3] ?? 'hard', SHARD = Number(process.argv[4] ?? 0);
const score: Score = [0, 0];
const league = (seed: number) => MODE.startsWith('hard') ? makeBot('hard', seed) : monteCarloBot({
  worlds: 40, params: { ...DEFAULT_PARAMS, cheapTrump: 'best' }, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true,
  bestOutsideLead: true, leavePartnersAce: true, keepOutsideAce: true, lastTrumpsFirst: true, cheapTrump: 'best',
});
const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => { const g = (groups[key] ??= [0, 0, 0]); g[0]++; g[1] += d; g[2] += d * d; };
const counts: Record<string, number> = {};
const count = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };
const examples: string[] = [];

const regular = makeBot('medium', 1);
const rng = createRng(28_122_600 + SHARD * 7919);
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
    const rank = (c: Card) => trumpRank(c, v.trump);
    const wins = v.current.plays.length === 0 ? [] : v.legal.filter((c) => isTrump(c, v.trump) && wouldWinNow(v, c)).sort((a, c) => rank(a) - rank(c));
    if (wins.length >= 2) {
      const low = wins[0]!;
      const seed = 4_200_000_000 + SHARD * 10_000_000 + hands * 20 + v.tricks.length * 4;
      const card = MODE === 'hard-all' ? wins[wins.length - 1]! : (MODE === 'medium' ? makeBot('medium', seed) : league(seed)).play(v);

      // Who's still to play, and could any of them beat the lowest winning trump?
      const toPlay = ([0, 1, 2, 3] as Seat[]).filter((s) => s !== v.seat && !v.sittingOut.includes(s) && !v.current.plays.some((p) => p.seat === s));
      const opps = toPlay.filter((s) => teamOf(s) !== teamOf(v.seat));
      const unseen = knowledgeOf(v).unseen.filter((c) => isTrump(c, v.trump)).map(rank);
      const voids = knownVoids(v);
      const live = opps.filter((s) => !voids.get(s)?.has(v.trump));
      const beatable = (c: Card) => live.length > 0 && unseen.some((r) => r > rank(c));
      const between = unseen.some((r) => r > rank(low) && r < rank(card));
      const when = toPlay.length === 0 ? 'last to play'
        : !beatable(low) ? 'opponents to play, none can beat the lowest'
        : !beatable(card) ? 'an opponent could beat the lowest, not the bigger one'
        : 'an opponent could beat either';
      const worth = between ? 'a stronger card spent' : 'cards of equal strength';
      const side = teamOf(v.seat) === v.makerTeam ? 'makers' : 'defenders';
      const alone = v.makerLoner !== null || v.loneDefender !== null ? 'somebody alone' : 'four players';
      count('decisions');
      const over = isTrump(card, v.trump) && wins.some((c) => sameCard(c, card)) && !sameCard(card, low);
      count(!isTrump(card, v.trump) || !wins.some((c) => sameCard(c, card)) ? 'left the trick' : over ? 'over-trumped' : 'lowest');
      if (over || MODE !== 'medium') count(`${over ? 'over' : 'other'} | ${when}`);
      if (over) {
        const run = (c: Card) => {
          const bots = [0, 1, 2, 3].map((k) => league(seed + 5 + k));
          let s = applyPlay(play, c);
          while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(view(s)));
          const r = scoreHand(contract, makerTricks(s)), mine = teamOf(v.seat), n = v.tricks.length;
          return {
            net: r.team === mine ? r.points : -r.points,
            now: teamOf(s.tricks[n]!.winner!) === mine ? 1 : 0,
            next: n < 4 ? (teamOf(s.tricks[n + 1]!.winner!) === mine ? 1 : 0) : null,
          };
        };
        const a = run(low), z = run(card), d = a.net - z.net;
        const trick = `trick ${v.tricks.length + 1}`;
        const sure = v.hand.filter((c) => isTrump(c, v.trump) && unseen.every((r) => r < rank(c))).length;
        const role = v.makerLoner === v.seat ? 'you are the loner' : v.loneDefender === v.seat ? 'you defend alone' : alone === 'somebody alone' ? 'an opponent is alone' : 'four players';
        const need = teamOf(v.seat) === v.makerTeam ? 3 - v.tricksWon[teamOf(v.seat)] : 3 - v.tricksWon[teamOf(v.seat)];
        if (between) for (const t of [`${sure} unbeatable`, `${sure} unbeatable | ${role}`, `${role}`, `${role} | ${partnerIsWinning(v) ? 'partner winning' : 'opponent winning'}`, `${sure} unbeatable | ${wins.length === v.legal.length && v.hand.every((c) => isTrump(c, v.trump)) ? 'only trumps' : 'other cards too'}`, `${sure} unbeatable | tricks needed ${need}`, `${sure} unbeatable | ${toPlay.length} to play`]) add(`BETWEEN ${t}`, d);
        for (const t of ['all', when, `${when} | ${worth}`, `${when} | ${worth} | ${side}`, `${when} | ${worth} | ${alone}`, `${when} | ${trick}`,
          `${when} | ${partnerIsWinning(v) ? 'partner winning' : 'opponent winning'}`]) add(t, d);
        add(`this trick won, lowest | ${when}`, a.now); add(`this trick won, bigger | ${when}`, z.now);
        if (a.next !== null) { add(`next trick won, lowest | ${when}`, a.next); add(`next trick won, bigger | ${when}`, z.next!); }
        if (examples.length < 3 && between && when !== 'an opponent could beat the lowest, not the bigger one')
          examples.push(`${when}; trump ${v.trump}; ${side}; hand ${v.hand.map(cardLabel).join(' ')}; on the table ${v.current.plays.map((p) => `${p.seat === partnerOf(v.seat) ? 'partner ' : ''}${cardLabel(p.card)}`).join(', ')}; played ${cardLabel(card)}, not ${cardLabel(low)}`);
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ level: MODE, hands, counts, groups, examples }));
