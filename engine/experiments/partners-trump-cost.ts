// League bots sometimes beat a trump their partner had already won with (Alex, 30 Dec 2026). What does the rule
// against it (leavePartnersTrump) cost? Each time the League bot without the rule plays a trump there, the hand is
// finished on the real cards from its card and from the outside card it throws with the rule, by the same bots.
// Points are for your side: with the rule, less without it.
// Usage: node experiments/partners-trump-cost.ts [seconds=60] [shard=0]; add up with experiments/outside-lead-sum.ts.
import { isTrump, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, teamOf } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Agent, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { wouldWinNow } from '../src/bots/knowledge.ts';
import { DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { leaveTrumpChoices, monteCarloBot } from '../src/bots/monteCarlo.ts';

const SECONDS = Number(process.argv[2] ?? 60), SHARD = Number(process.argv[3] ?? 0);
const score: Score = [0, 0];
const league = (seed: number, rule: boolean): Agent => monteCarloBot({
  worlds: 40, params: DEFAULT_PARAMS, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true, bestOutsideLead: true,
  leavePartnersAce: true, leavePartnersTrump: rule, keepOutsideAce: true, lastTrumpsFirst: true, cheapTrump: 'best',
});
const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => { const g = (groups[key] ??= [0, 0, 0]); g[0]++; g[1] += d; g[2] += d * d; };
const counts: Record<string, number> = { turns: 0, 'broke the rule': 0 };
const regular = ruleBot();
const rng = createRng(30_122_800 + SHARD * 7919);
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
    if (leaveTrumpChoices(v)) {
      counts.turns!++;
      const seed = 6_000_000 + SHARD * 1_000_000 + hands * 5 + v.tricks.length;
      const old = league(seed, false).play(v);
      if (isTrump(old, v.trump)) {
        counts['broke the rule']!++;
        const finish = (c: Card) => {
          const bots = [0, 1, 2, 3].map((k) => league(seed + 7 + k, true));
          let s = applyPlay(here, c);
          while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(playView(s, s.turn, score, 10, deal.upcard, b.history)));
          const r = scoreHand(contract, makerTricks(s));
          return r.team === teamOf(v.seat) ? r.points : -r.points;
        };
        const d = finish(league(seed, true).play(v)) - finish(old);
        const did = wouldWinNow(v, old) ? "beat partner's trump" : 'threw a lower trump';
        for (const k of ['all', did, `${did} | trick ${v.tricks.length + 1}`, `${did} | ${teamOf(v.seat) === v.makerTeam ? 'makers' : 'defenders'}`]) add(k, d);
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ level: 'hard', hands, counts, groups }));
