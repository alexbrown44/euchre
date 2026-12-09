// How often does each app bot, as a defender on the opening lead, lead a trump when it had a
// card of another suit? (Alex's question, 9 Dec 2026.) Plays League-level games and watches
// every defender's opening lead; the bots are exactly as the app makes them.
//
// Usage: node experiments/defender-leads.ts [level=hard] [games=100] [firstGame=0] [recheckDeals=0]
//   recheckDeals: re-run each trump lead with this many imagined deals (e.g. 2000) for a second opinion.
// Prints progress to stderr, then one JSON line.

import { createRng } from '../src/rng.ts';
import { playGame, type Agent, type PlayView } from '../src/game.ts';
import { isTrump } from '../src/cards.ts';
import { teamOf } from '../src/deal.ts';
import { makeBot, type Difficulty } from '../../app/src/game/bots.ts';
import { monteCarloBot } from '../src/bots/monteCarlo.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';

/** A second opinion on each trump lead: the same method with many more imagined deals. */
const RECHECK = Number(process.argv[5] ?? 0);
const big = RECHECK > 0 ? monteCarloBot({ worlds: RECHECK, params: DEFAULT_PARAMS, seed: 99, fitCalls: true }) : null;

const LEVEL = (process.argv[2] ?? 'hard') as Difficulty;
const GAMES = Number(process.argv[3] ?? 100);
const FIRST = Number(process.argv[4] ?? 0);

const tally = { recheckedTrump: 0, recheckStillTrump: 0, openingLeads: 0, couldAvoidTrump: 0, ledTrump: 0, ledTrumpWithOther: 0, ledTrumpByHand: {} as Record<string, number> };

function watch(bot: Agent): Agent {
  return {
    name: bot.name,
    bid: (v) => bot.bid(v),
    play: (v: PlayView) => {
      const card = bot.play(v);
      const opening = v.tricks.length === 0 && v.current.plays.length === 0;
      const defender = teamOf(v.seat) !== v.makerTeam;
      if (opening && defender && v.makerLoner === null) {
        tally.openingLeads++;
        const trumps = v.hand.filter((c) => isTrump(c, v.trump)).length;
        const other = v.legal.some((c) => !isTrump(c, v.trump));
        if (other) tally.couldAvoidTrump++;
        if (isTrump(card, v.trump)) {
          tally.ledTrump++;
          if (other) {
            tally.ledTrumpWithOther++;
            tally.ledTrumpByHand[`${trumps} trumps`] = (tally.ledTrumpByHand[`${trumps} trumps`] ?? 0) + 1;
            if (big) {
              tally.recheckedTrump++;
              if (isTrump(big.play(v), v.trump)) tally.recheckStillTrump++;
            }
          }
        }
      }
      return card;
    },
  };
}

for (let g = FIRST; g < FIRST + GAMES; g++) {
  const agents = [0, 1, 2, 3].map((i) => watch(makeBot(LEVEL, 10_000 * (i + 1) + g)));
  playGame({ agents, target: 10, rng: createRng(700_000 + g) });
  if ((g - FIRST + 1) % 10 === 0) process.stderr.write(`${LEVEL}: ${g - FIRST + 1}/${GAMES} games\n`);
}
console.log(JSON.stringify({ level: LEVEL, games: GAMES, ...tally }));
