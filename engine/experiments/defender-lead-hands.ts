// Hand by hand: is the League bot's trump lead as a defender worth more or less than its best
// lead from another suit? (Alex's question, 9 Dec 2026.) The 20,400-game tournament found no
// difference in games won, but it could only have seen an effect of about half a point per lead.
//
// Plays games with the app's League bots. Whenever a defender on the opening lead would lead a
// trump while holding another suit, the position is branched: one copy with that trump, one with
// the card the League bot picks when it may not lead trump. Both copies are played out to the end
// of the hand by League bots, on the real cards, several times with the same bot seeds on each
// side. The difference is in points for the defenders, counting only points that can still win
// the game (as the hand review does), and also in raw points. The game then carries on as normal.
//
// A second mode, 'oneLowTrump' (Alex's follow-up): every defender's opening lead holding exactly one
// trump below the Left Bower and another suit, whatever the bot would lead. That trump against the
// best other lead, split by where the maker sits: on the leader's left (the dealer's partner, who
// plays next with the other defender still to come) or the dealer (who plays last).
//
// Usage: node experiments/defender-lead-hands.ts [games=100] [firstGame=0] [repeats=4] [mode=trumpChosen|oneLowTrump]
// Prints progress to stderr, then one JSON line per batch.

import { isTrump, trumpRank, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, leftOf, teamOf, type Seat } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay, type PlayState } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Agent, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const GAMES = Number(process.argv[2] ?? 100);
const FIRST = Number(process.argv[3] ?? 0);
const REPEATS = Number(process.argv[4] ?? 4);
const MODE = (process.argv[5] ?? 'trumpChosen') as 'trumpChosen' | 'oneLowTrump';
const TARGET = 10;

interface Group { n: number; sumCounted: number; sumSqCounted: number; sumRaw: number }
const groups = new Map<string, Group>();
function add(key: string, counted: number, raw: number) {
  const g = groups.get(key) ?? { n: 0, sumCounted: 0, sumSqCounted: 0, sumRaw: 0 };
  g.n++;
  g.sumCounted += counted;
  g.sumSqCounted += counted * counted;
  g.sumRaw += raw;
  groups.set(key, g);
}

/** Play the hand out from `state` with fresh League bots; points for `team`, counted and raw. */
function playOut(state: PlayState, team: number, score: Score, upcard: Card, calls: Parameters<typeof playView>[5], seed: number) {
  const bots = [0, 1, 2, 3].map((i) => makeBot('hard', seed + i));
  let s = state;
  while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(playView(s, s.turn, score, TARGET, upcard, calls)));
  const r = scoreHand(s.contract, makerTricks(s));
  const counted = Math.min(r.points, Math.max(1, TARGET - score[r.team]!));
  const sign = r.team === team ? 1 : -1;
  return { counted: sign * counted, raw: sign * r.points };
}

let positions = 0;
for (let g = FIRST; g < FIRST + GAMES; g++) {
  const rng = createRng(900_000 + g);
  const agents: Agent[] = [0, 1, 2, 3].map((i) => makeBot('hard', 30_000 + g * 10 + i));
  let dealer = chooseFirstDealer(rng);
  let score: Score = [0, 0];
  for (let hand = 0; score[0] < TARGET && score[1] < TARGET && hand < 200; hand++) {
    const deal = dealHand(dealer, rng);
    let bidding = startBidding(deal);
    while (bidding.turn !== null) bidding = applyBidAction(bidding, agents[bidding.turn]!.bid(bidView(bidding, bidding.turn, score, TARGET)));
    if (bidding.phase !== 'thrownIn') {
      const contract = contractOf(bidding);
      let play = startPlay(contract, deal.dealer);
      const calls = bidding.history;
      // The opening lead: is it a defender's trump lead with another suit in hand?
      const leader = play.turn!;
      const v = playView(play, leader, score, TARGET, deal.upcard, calls);
      const defender = teamOf(leader) !== contract.makerTeam && contract.makerLoner === null && contract.loneDefender === null;
      if (defender && v.legal.some((c) => !isTrump(c, v.trump))) {
        const seed = 40_000_000 + g * 1000 + hand * 10;
        const held = v.hand.filter((c) => isTrump(c, v.trump));
        const oneLow = held.length === 1 && trumpRank(held[0]!, v.trump) < 6;
        const chosen = MODE === 'oneLowTrump' ? (oneLow ? held[0]! : null) : makeBot('hard', seed).play(v);
        if (chosen && isTrump(chosen, v.trump)) {
          const other = monteCarloBot({ worlds: 40, params: DEFAULT_PARAMS, seed, fitCalls: true, bossTrumpLead: true, defenderNoTrumpLead: true }).play(v);
          const team = teamOf(leader);
          let counted = 0;
          let raw = 0;
          for (let r = 0; r < REPEATS; r++) {
            const s = 50_000_000 + positions * 100 + r * 4;
            const a = playOut(applyPlay(play, chosen), team, score, deal.upcard, calls, s);
            const b = playOut(applyPlay(play, other), team, score, deal.upcard, calls, s);
            counted += a.counted - b.counted;
            raw += a.raw - b.raw;
          }
          counted /= REPEATS;
          raw /= REPEATS;
          positions++;
          const trumps = v.hand.filter((c) => isTrump(c, v.trump));
          const top = trumps.some((c) => trumpRank(c, v.trump) >= 7); // the Benny or the Right Bower
          const otherKind = !isTrump(other, v.trump) && other.kind === 'suited' && other.rank === 'A' ? 'off-suit Ace' : 'other off-suit card';
          add('all', counted, raw);
          add(`${trumps.length} trumps`, counted, raw);
          add(top ? 'holds the Benny or Right Bower' : 'no Benny or Right Bower', counted, raw);
          add(`alternative: ${otherKind}`, counted, raw);
          const makerNext = contract.maker === leftOf(leader);
          add(makerNext ? "maker plays next (the dealer's partner)" : 'maker plays last (the dealer)', counted, raw);
          if (MODE === 'oneLowTrump') add(`${makerNext ? 'maker next' : 'maker last'}, alternative: ${otherKind}`, counted, raw);
          add(`trump led: ${trumpRank(chosen, v.trump) >= 7 ? 'Benny or Right' : trumpRank(chosen, v.trump) === 6 ? 'Left Bower' : 'a lower trump'}`, counted, raw);
        }
      }
      while (play.turn !== null) play = applyPlay(play, agents[play.turn]!.play(playView(play, play.turn, score, TARGET, deal.upcard, calls)));
      const result = scoreHand(contract, makerTricks(play));
      const next: [number, number] = [score[0], score[1]];
      next[result.team] += result.points;
      score = next;
    }
    dealer = leftOf(dealer) as Seat;
  }
  if ((g - FIRST + 1) % 25 === 0) process.stderr.write(`${g - FIRST + 1}/${GAMES} games, ${positions} positions\n`);
}

console.log(JSON.stringify({ mode: MODE, games: GAMES, repeats: REPEATS, positions, groups: Object.fromEntries(groups) }));
