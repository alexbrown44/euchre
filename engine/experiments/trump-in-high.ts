// "Don't piss on it" (Alex, 30 Dec 2026): out of the suit led, holding two or more trumps that would win the trick
// as it stands, with an opponent still to play who might beat the lowest of them: trump in low or high?
// Every such turn is tested, whatever the bots would do. The hand is finished on the real cards from each choice by
// the same bots. Points are for your side, compared with the lowest winning trump.
//
// Hands are dealt, called and played up to that point by Regular bots (League bots make the same calls).
// Usage: node experiments/trump-in-high.ts [seconds=60] [finish=hard|medium] [shard=0]
// Prints one JSON line; add shards together with experiments/outside-lead-sum.ts.

import { cardLabel, effectiveSuit, isTrump, sameCard, trumpRank, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, partnerOf, teamOf, type Seat } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, makerTricks, startPlay, type PlayState } from '../src/play.ts';
import { scoreHand } from '../src/scoring.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { knowledgeOf, partnerIsWinning, wouldWinNow } from '../src/bots/knowledge.ts';
import { knownVoids } from '../src/bots/monteCarlo.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 60), FINISH = (process.argv[3] ?? 'hard') as 'hard' | 'medium', SHARD = Number(process.argv[4] ?? 0);
const score: Score = [0, 0];
const groups: Record<string, [number, number, number]> = {};
const add = (key: string, d: number) => { const g = (groups[key] ??= [0, 0, 0]); g[0]++; g[1] += d; g[2] += d * d; };
const counts: Record<string, number> = {};
const count = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };
const examples: string[] = [];

const regular = makeBot('medium', 1);
const rng = createRng(30_122_600 + SHARD * 7919);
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
    const v = view(play), here = play;
    const rank = (c: Card) => trumpRank(c, v.trump);
    const led = v.current.plays[0] ? effectiveSuit(v.current.plays[0].card, v.trump) : null;
    const wins = led === null || led === v.trump ? [] : v.legal.filter((c) => isTrump(c, v.trump) && wouldWinNow(v, c)).sort((x, y) => rank(x) - rank(y));
    if (wins.length >= 2) {
      const low = wins[0]!, high = wins[wins.length - 1]!;
      const toPlay = ([0, 1, 2, 3] as Seat[]).filter((s) => s !== v.seat && !v.sittingOut.includes(s) && !v.current.plays.some((p) => p.seat === s));
      const voids = knownVoids(v);
      const live = toPlay.filter((s) => teamOf(s) !== teamOf(v.seat) && !voids.get(s)?.has(v.trump));
      const unseen = knowledgeOf(v).unseen.filter((c) => isTrump(c, v.trump)).map(rank);
      const above = (c: Card) => unseen.filter((r) => r > rank(c)).length;
      // Alex's situation: the lowest could be beaten, and the highest is a stronger card, not an equal.
      if (live.length > 0 && above(low) > above(high)) {
        const seed = 3_700_000_000 + SHARD * 10_000_000 + hands * 20 + v.tricks.length * 4;
        const run = (c: Card) => {
          const bots = [0, 1, 2, 3].map((k) => makeBot(FINISH, seed + 5 + k));
          let s = applyPlay(here, c);
          while (s.turn !== null) s = applyPlay(s, bots[s.turn]!.play(view(s)));
          const r = scoreHand(contract, makerTricks(s)), mine = teamOf(v.seat), n = v.tricks.length;
          return {
            net: r.team === mine ? r.points : -r.points,
            now: teamOf(s.tricks[n]!.winner!) === mine ? 1 : 0,
            next: n < 4 ? (teamOf(s.tricks[n + 1]!.winner!) === mine ? 1 : 0) : null,
          };
        };
        const sure = wins.filter((c) => above(c) === 0).length;
        const kind = sure === 0 ? 'highest could be beaten' : `highest is unbeatable (${sure} such)`;
        const role = v.makerLoner === v.seat ? 'you are the loner' : v.loneDefender === v.seat ? 'you defend alone'
          : v.makerLoner !== null || v.loneDefender !== null ? 'somebody else alone' : 'four players';
        const side = teamOf(v.seat) === v.makerTeam ? 'makers' : 'defenders';
        const who = partnerIsWinning(v) ? 'partner winning' : 'opponent winning';
        const a = run(low), z = run(high), d = z.net - a.net;
        const need = 3 - v.tricksWon[teamOf(v.seat)];
        const lowLabel = low.kind === 'suited' && low.suit === v.trump && low.rank !== 'J' ? low.rank : 'bower';
        const base = `${kind} | ${who}`;
        for (const t of ['HIGH all', `HIGH ${kind}`, `HIGH ${who}`, `HIGH ${base}`, `HIGH ${base} | ${role}`, `HIGH ${base} | ${toPlay.length} to play`, `HIGH ${base} | ${side}`,
          `HIGH ${base} | trick ${v.tricks.length + 1}`, `HIGH ${base} | lowest is ${lowLabel}`, `HIGH ${base} | ${wins.length} winning trumps`, `HIGH ${base} | tricks needed ${need}`,
          ...(sure === 0 ? [`HIGH ${base} | ${above(high)} out above highest`, `HIGH ${base} | ${above(low) - above(high)} out between`] : [])]) add(t, d);
        for (const t of ['all', kind, base]) {
          add(`trick won, lowest | ${t}`, a.now); add(`trick won, highest | ${t}`, z.now);
          if (a.next !== null) { add(`next won, lowest | ${t}`, a.next); add(`next won, highest | ${t}`, z.next!); }
        }
        // Where might going high be right? What's known of the opponents still to play, and what's been played.
        const voidLed = live.some((s) => voids.get(s)?.has(led));
        const ledBefore = v.tricks.some((t) => effectiveSuit(t.plays[0]!.card, v.trump) === led);
        const trumped = v.current.plays.some((p) => isTrump(p.card, v.trump));
        const partners = v.current.plays.find((p) => p.seat === partnerOf(v.seat))?.card;
        const holding = who === 'opponent winning' ? (trumped ? 'they have trumped' : 'nobody has trumped')
          : isTrump(partners!, v.trump) ? 'partner has trumped' : partners!.kind === 'suited' && partners!.rank === 'A' ? "partner's Ace" : "partner's lower card";
        const label = (c: Card) => (c.kind === 'benny' ? 'Benny' : c.rank === 'J' ? (c.suit === v.trump ? 'Right' : 'Left') : c.rank);
        for (const t of [voidLed ? 'opponent to play known out of the suit' : ledBefore ? 'suit led before, nobody known out' : 'first time the suit is led', holding,
          `${holding} | ${voidLed ? 'opponent known out' : 'not known out'}`, `highest is ${label(high)}`, `maker still to play: ${live.includes(v.maker)}`,
          `${v.hand.length} cards left, ${v.hand.filter((c) => isTrump(c, v.trump)).length} trumps`]) add(`WHERE ${kind} | ${who} | ${t}`, d);
        // With a choice in between: the strongest that could be beaten, against the lowest and the highest.
        const middle = wins.filter((c) => !sameCard(c, low) && !sameCard(c, high) && above(c) > above(high) && above(c) < above(low)).pop();
        if (middle) {
          const m = run(middle);
          for (const t of [kind, base, `${base} | ${role}`]) { add(`MIDDLE over lowest | ${t}`, m.net - a.net); add(`MIDDLE over highest | ${t}`, m.net - z.net); }
        }
        // What the bots do now.
        for (const [name, bot] of [['Regular', makeBot('medium', seed)], ['League', makeBot('hard', seed)]] as const) {
          const c = bot.play(v);
          if (name === 'League') add(`CHOICE ${base} | League plays the ${!wins.some((w) => sameCard(w, c)) ? 'trick off' : above(c) === above(low) ? 'lowest' : above(c) === above(high) ? 'highest' : 'between'}`, d);
          count(`${name} | ${base} | ${!wins.some((w) => sameCard(w, c)) ? 'does not trump' : above(c) === above(low) ? 'lowest' : above(c) === above(high) ? 'highest' : 'between'}`);
        }
        if (examples.length < 4 && d !== 0)
          examples.push(`${base}; ${side}, ${role}; trick ${v.tricks.length + 1}; trump ${v.trump}; hand ${v.hand.map(cardLabel).join(' ')}; table ${v.current.plays.map((p) => `${p.seat === partnerOf(v.seat) ? 'partner ' : ''}${cardLabel(p.card)}`).join(', ')}; ${cardLabel(high)} over ${cardLabel(low)}: ${d > 0 ? '+' : ''}${d}`);
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ level: FINISH, hands, counts, groups, examples }));
