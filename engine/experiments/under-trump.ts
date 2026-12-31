// An opponent has trumped an outside lead, and a League bot throws a trump too low to win, holding an outside card
// (Alex, 31 Dec 2026). How often does each bot do it, and what does it cost? Two tests, hands finished on the real
// cards by League bots; points are for your side, so a plus means the lower trump was the worse card.
//   picked: turns where League threw the lower trump, against the card it plays with the rule (noUnderTrump).
//   every:  one turn in 4 that fits, lowest losing trump against lowest outside card, whatever League would do.
// Usage: node experiments/under-trump.ts [seconds=60] [shard=0]; add up with experiments/outside-lead-sum.ts.
import { cardLabel, isTrump, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, teamOf } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Agent, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { keepValue } from '../src/bots/evaluate.ts';
import { wouldWinNow } from '../src/bots/knowledge.ts';
import { DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { monteCarloBot, underTrumpChoices } from '../src/bots/monteCarlo.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 60), SHARD = Number(process.argv[3] ?? 0);
const score: Score = [0, 0];
const league = (seed: number, rule: boolean): Agent => monteCarloBot({
  worlds: 40, params: DEFAULT_PARAMS, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true, bestOutsideLead: true,
  leavePartnersAce: true, leavePartnersTrump: true, noUnderTrump: rule, keepOutsideAce: true, lastTrumpsFirst: true, cheapTrump: 'best',
});
const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => { const g = (groups[key] ??= [0, 0, 0]); g[0]++; g[1] += d; g[2] += d * d; };
const counts: Record<string, number> = { turns: 0, League: 0, Regular: 0, Beginner: 0 };
const examples: string[] = [];
const regular = ruleBot();
const rng = createRng(31_122_600 + SHARD * 7919);
const end = Date.now() + SECONDS * 1000;
let hands = 0;
for (; Date.now() < end; hands++) {
  const deal = dealHand(chooseFirstDealer(rng), rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, regular.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  const contract = contractOf(b);
  let play = startPlay(contract, deal.dealer);
  while (play.turn !== null) {
    const here = play, v = playView(play, play.turn, score, 10, deal.upcard, b.history);
    if (underTrumpChoices(v)) {
      counts.turns!++;
      const seed = 6_000_000 + SHARD * 1_000_000 + hands * 5 + v.tricks.length;
      const under = (c: Card) => isTrump(c, v.trump) && !wouldWinNow(v, c);
      const finish = (c: Card) => {
        const bots = [0, 1, 2, 3].map((k) => league(seed + 7 + k, true));
        let s = applyPlay(here, c);
        while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(playView(s, s.turn, score, 10, deal.upcard, b.history)));
        const r = scoreHand(contract, makerTricks(s));
        return r.team === teamOf(v.seat) ? r.points : -r.points;
      };
      const outside = v.legal.filter((c) => !isTrump(c, v.trump));
      const kinds = [
        outside.every((c) => c.kind === 'suited' && c.rank === 'A') ? 'only outside Aces' : 'has a lower outside card',
        teamOf(v.seat) === v.makerTeam ? 'makers' : 'defenders',
        v.legal.some((c) => isTrump(c, v.trump) && wouldWinNow(v, c)) ? 'could have won' : "couldn't win",
        `${v.hand.filter((c) => isTrump(c, v.trump)).length} trumps`,
        v.sittingOut.length > 0 ? 'somebody alone' : 'four players',
      ];
      if (under(regular.play(v))) counts.Regular!++;
      if (under(makeBot('easy', seed).play(v))) counts.Beginner!++;
      const old = league(seed, false).play(v);
      if (under(old)) {
        counts.League!++;
        const now = league(seed, true).play(v);
        const d = finish(now) - finish(old);
        for (const k of ['all', ...kinds]) add(`picked | ${k}`, d);
        if (examples.length < 2) examples.push(`trick ${v.tricks.length + 1}, trump ${v.trump}, hand ${v.hand.map(cardLabel).join(' ')}, table ${v.current.plays.map((p) => cardLabel(p.card)).join(' ')}, played ${cardLabel(old)}, with the rule ${cardLabel(now)}`);
      }
      if (rng() < 0.25) {
        const low = (cs: Card[]) => cs.reduce((a, c) => (keepValue(c, v.trump) < keepValue(a, v.trump) ? c : a));
        const d = finish(low(outside)) - finish(low(v.legal.filter(under)));
        for (const k of ['all', ...kinds]) add(`every | ${k}`, d);
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ level: 'hard', hands, counts, groups, examples }));
