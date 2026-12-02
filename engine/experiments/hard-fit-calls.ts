// The Hard bot with imagined deals that fit the calls, against the Hard bot as it was
// (imagined deals that ignore the calls). Alex's question, 2 Dec 2026: the Hard bot sometimes
// leads low off-suit where a good player would draw trumps.
//
// Both sides play the same deals, swapping seats every game. Also records, for each side:
//   - the makers' opening lead (both partners playing): how often it is the guide's lead
//     (the coach's card), and how often it's a trump;
//   - how long each card decision takes.
//
// Usage: node experiments/hard-fit-calls.ts [games=200] [firstGame=0] [worlds=40]
// Prints one JSON line, so batches can run side by side and be added up.

import { cardId, isTrump } from '../src/cards.ts';
import { createRng } from '../src/rng.ts';
import { playGame, type Agent, type PlayView } from '../src/game.ts';
import { teamOf } from '../src/deal.ts';
import { COACH_PARAMS, DEFAULT_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { fitStats, monteCarloBot } from '../src/bots/monteCarlo.ts';

const GAMES = Number(process.argv[2] ?? 200);
const FIRST = Number(process.argv[3] ?? 0);
const WORLDS = Number(process.argv[4] ?? 40);
const TARGET = 10;

const guide = ruleBot(COACH_PARAMS);

interface Tally { leads: number; guideLeads: number; trumpLeads: number; decisions: number; ms: number; maxMs: number }
const blank = (): Tally => ({ leads: 0, guideLeads: 0, trumpLeads: 0, decisions: 0, ms: 0, maxMs: 0 });
const tally = { fit: blank(), old: blank() };

function watched(bot: Agent, t: Tally): Agent {
  return {
    name: bot.name,
    bid: (v) => bot.bid(v),
    play: (v: PlayView) => {
      const start = performance.now();
      const card = bot.play(v);
      const ms = performance.now() - start;
      if (v.legal.length > 1) {
        t.decisions++;
        t.ms += ms;
        t.maxMs = Math.max(t.maxMs, ms);
      }
      const opening = v.tricks.length === 0 && v.current.plays.length === 0;
      if (opening && teamOf(v.seat) === v.makerTeam && v.makerLoner === null && v.loneDefender === null) {
        t.leads++;
        if (cardId(card) === cardId(guide.play(v))) t.guideLeads++;
        if (isTrump(card, v.trump)) t.trumpLeads++;
      }
      return card;
    },
  };
}

let fitWins = 0;
for (let g = FIRST; g < FIRST + GAMES; g++) {
  // Fresh bots each game, seeded by the game, so batches don't depend on each other.
  const fit = watched(monteCarloBot({ worlds: WORLDS, params: DEFAULT_PARAMS, seed: 1000 + g, fitCalls: true }, 'Fit'), tally.fit);
  const old = watched(monteCarloBot({ worlds: WORLDS, params: DEFAULT_PARAMS, seed: 1000 + g }, 'Old'), tally.old);
  const fitNS = g % 2 === 0;
  const agents = fitNS ? [fit, old, fit, old] : [old, fit, old, fit];
  const game = playGame({ agents, target: TARGET, rng: createRng(g) });
  if ((game.winner === 0) === fitNS) fitWins++;
}

console.log(JSON.stringify({ games: GAMES, fitWins, tally, fitStats }));
