// The League bot with a fixed rule, against the League bot as the app has it. Alex's question,
// 9 Dec 2026: the League bot's defenders sometimes open with a trump, which the guide says not to
// do (Finding 8: cash an off-suit winner, else lead low off-suit). With the rule, a defender on
// the opening lead who holds another suit doesn't lead trump; the imagined deals choose among the
// other cards. Both sides are otherwise the app's League bot (calls fitted, boss trump lead).
//
// Seats swap every game. Also records, for the League bot as it is, how often a defender opened
// with a trump while holding another suit.
//
// Usage: node experiments/defender-no-trump-lead.ts [games=200] [firstGame=0] [worlds=40]
// Prints progress to stderr every 50 games, then one JSON line, so batches can run side by side.

import { isTrump } from '../src/cards.ts';
import { createRng } from '../src/rng.ts';
import { playGame, type Agent, type PlayView } from '../src/game.ts';
import { DEFAULT_PARAMS } from '../src/bots/ruleBot.ts';
import { defenderLeadChoices, monteCarloBot } from '../src/bots/monteCarlo.ts';

const GAMES = Number(process.argv[2] ?? 200);
const FIRST = Number(process.argv[3] ?? 0);
const WORLDS = Number(process.argv[4] ?? 40);
const TARGET = 10;

const tally = { applies: 0, ledTrump: 0 };

function watched(bot: Agent): Agent {
  return {
    name: bot.name,
    bid: (v) => bot.bid(v),
    play: (v: PlayView) => {
      const card = bot.play(v);
      if (defenderLeadChoices(v).length < v.legal.length) {
        tally.applies++;
        if (isTrump(card, v.trump)) tally.ledTrump++;
      }
      return card;
    },
  };
}

let ruleWins = 0;
let rulePoints = 0; // the rule side's points minus the other side's, over all games
for (let g = FIRST; g < FIRST + GAMES; g++) {
  const common = { worlds: WORLDS, params: DEFAULT_PARAMS, seed: 1000 + g, fitCalls: true, bossTrumpLead: true };
  const rule = monteCarloBot({ ...common, defenderNoTrumpLead: true }, 'Rule');
  const now = watched(monteCarloBot(common, 'Now'));
  const ruleNS = g % 2 === 0;
  const agents = ruleNS ? [rule, now, rule, now] : [now, rule, now, rule];
  const game = playGame({ agents, target: TARGET, rng: createRng(g) });
  if ((game.winner === 0) === ruleNS) ruleWins++;
  const [ns, ew] = game.score;
  rulePoints += ruleNS ? ns - ew : ew - ns;
  if ((g - FIRST + 1) % 50 === 0) process.stderr.write(`${g - FIRST + 1}/${GAMES}\n`);
}

console.log(JSON.stringify({ games: GAMES, ruleWins, rulePoints, tally }));
