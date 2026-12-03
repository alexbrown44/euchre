// The League bot with a fixed rule, against the League bot as it is. Alex's question, 2 Dec 2026:
// "if they are the maker, and have the lead and have the best trump (not yet played), they lead
// with that trump". The League bot treats that lead as its default but plays another card when
// its imagined deals score that card higher.
//
// Both sides play the same deals, swapping seats every game. Also records, for the League bot as
// it is, how often the rule applies and how often it leads something else.
//
// Usage: node experiments/boss-trump-lead.ts [games=200] [firstGame=0] [worlds=40]
// Prints one JSON line, so batches can run side by side and be added up.

import { cardId } from '../src/cards.ts';
import { createRng } from '../src/rng.ts';
import { playGame, type Agent, type PlayView } from '../src/game.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';
import { bossTrumpToLead, monteCarloBot } from '../src/bots/monteCarlo.ts';

const GAMES = Number(process.argv[2] ?? 200);
const FIRST = Number(process.argv[3] ?? 0);
const WORLDS = Number(process.argv[4] ?? 40);
const TARGET = 10;

const tally = { applies: 0, otherLead: 0, openingApplies: 0, openingOther: 0 };

function watched(bot: Agent): Agent {
  return {
    name: bot.name,
    bid: (v) => bot.bid(v),
    play: (v: PlayView) => {
      const card = bot.play(v);
      const boss = bossTrumpToLead(v);
      if (boss) {
        const opening = v.tricks.length === 0;
        tally.applies++;
        if (opening) tally.openingApplies++;
        if (cardId(card) !== cardId(boss)) {
          tally.otherLead++;
          if (opening) tally.openingOther++;
        }
      }
      return card;
    },
  };
}

let ruleWins = 0;
for (let g = FIRST; g < FIRST + GAMES; g++) {
  const rule = monteCarloBot({ worlds: WORLDS, params: DEFAULT_PARAMS, seed: 1000 + g, fitCalls: true, bossTrumpLead: true }, 'Rule');
  const now = watched(monteCarloBot({ worlds: WORLDS, params: DEFAULT_PARAMS, seed: 1000 + g, fitCalls: true }, 'Now'));
  const ruleNS = g % 2 === 0;
  const agents = ruleNS ? [rule, now, rule, now] : [now, rule, now, rule];
  const game = playGame({ agents, target: TARGET, rng: createRng(g) });
  if ((game.winner === 0) === ruleNS) ruleWins++;
}

console.log(JSON.stringify({ games: GAMES, ruleWins, tally }));
