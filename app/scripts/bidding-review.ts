// Writes BIDDING_QUIZ_REVIEW.md, the "Would you call?" questions for a person to check, from the app's bank.
// build-bidding-bank.ts calls it for a new bank; after engine/experiments/quiz-update.ts, run it on its own:
//   node scripts/bidding-review.ts      (from app/)

import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { cardLabel, sortHand } from '../../engine/src/cards.ts';
import {
  actionKey, bestOption, cards, CLOSE, describeHand, grade, guideDiffers, guideHeading, guideRule, optionLabel, whyTheyDiffer, pts, ROLE_TEXT, roleOf, saidLabel, seatName,
  type BankQuestion, type Level,
} from '../src/learn/bidding.ts';

/**
 * Starter questions have exactly one right answer, at least this far ahead of everything else, and it's the
 * answer the guide's rule of thumb gives: beginners should learn the rules of thumb first.
 */
export const BEGINNER_GAP = 0.4;

export function writeReview(bank: BankQuestion[], note: string): void {
  const count = (level: Level, pred: (q: BankQuestion) => boolean) => bank.filter((q) => q.level === level && pred(q)).length;
  let md = `# Bidding quiz: questions for review\n\n`;
  md += `These are the "Would you call?" questions in the app's Learn mode. Each is a real deal: league-style bots bid until it's your turn, then every choice was scored by dealing the hidden cards a few hundred ways (keeping only deals that fit the calls so far) and playing each choice out. Numbers are **average net points per hand for your team**; score 0-0, game to 10.\n\n`;
  md += `A choice counts as right if it is the best, or within ${CLOSE} points a hand of it (or within the measuring error). **Starter** questions have one clear answer, at least ${BEGINNER_GAP} points ahead of the next choice, and it's the answer the guide's rule of thumb gives.\n\n`;
  md += `| | Starter | Seasoned |\n|---|---:|---:|\n`;
  md += `| Questions | ${count('beginner', () => true)} | ${count('seasoned', () => true)} |\n`;
  md += `| Answer is a call | ${count('beginner', (q) => bestOption(q).action.type !== 'pass')} | ${count('seasoned', (q) => bestOption(q).action.type !== 'pass')} |\n`;
  md += `| Answer is alone | ${count('beginner', (q) => { const a = bestOption(q).action; return (a.type === 'orderUp' || a.type === 'name') && a.alone; })} | ${count('seasoned', (q) => { const a = bestOption(q).action; return (a.type === 'orderUp' || a.type === 'name') && a.alone; })} |\n`;
  md += `| The guide's rule of thumb gets it wrong | ${count('beginner', (q) => grade(q, actionKey(q.guide)) === 'wrong')} | ${count('seasoned', (q) => grade(q, actionKey(q.guide)) === 'wrong')} |\n\n`;
  md += `${note}\n\n`;
  md += `If an answer looks wrong for our league, note its number and I'll look at it.\n`;
  const differs = bank
    .filter((q) => q.level === 'seasoned')
    .map((q, i) => ({ q, n: `Q${i + 1}` }))
    .filter(({ q }) => guideDiffers(q));
  if (differs.length) {
    md += `\n**Where the guide's rule of thumb and the simulator disagree** (worth a look, both for the quiz and for the guide): ${differs.map((d) => d.n).join(', ')}.\n`;
  }

  for (const level of ['beginner', 'seasoned'] as Level[]) {
    md += `\n## ${level === 'beginner' ? 'Starter' : 'Seasoned'} questions\n`;
    bank.filter((q) => q.level === level).forEach((q, i) => {
      const role = roleOf(q.seat, q.dealer);
      const dealer = seatName(q, q.dealer);
      const hand = sortHand(cards(q.hand), null).map(cardLabel).join(' ');
      const up = cardLabel(cards([q.upcard])[0]!);
      const calls = q.history.length ? q.history.map((h) => `${seatName(q, h.seat)}: ${saidLabel(h.action)}`).join(', ') : 'none yet';
      md += `\n### ${level === 'beginner' ? 'S' : 'Q'}${i + 1} · ${q.phase === 'round1' ? 'Round one' : 'Round two'}, you are ${dealer === 'You' ? 'the dealer' : ROLE_TEXT[role]}\n\n`;
      md += `- **Your hand:** ${hand} · **${q.phase === 'round1' ? 'Turned up' : 'Turned down'}:** ${up} · **Calls so far:** ${calls}\n`;
      for (const line of describeHand(q)) md += `- ${line}\n`;
      md += `- **Answer:** ${optionLabel(q, bestOption(q).action)} · guide's rule: ${optionLabel(q, q.guide)}${q.leagueBacked ? ' (**differs**; league players back the guide, so it counts as right)' : guideDiffers(q) ? ' (**differs**)' : ''} · guide section: ${guideHeading(q)}\n\n`;
      if (guideDiffers(q)) {
        md += `> **Two views.** *Guide's rule of thumb:* ${guideRule(q)} It points to **${optionLabel(q, q.guide)}**. *Simulator, for this exact hand:* **${optionLabel(q, bestOption(q).action)}**.\n>\n> **Why they can differ:**\n`;
        for (const r of whyTheyDiffer(q)) md += `> - ${r}\n`;
        md += '\n';
      }
      md += `| Choice | Points a hand | |\n|---|---:|---|\n`;
      for (const o of [...q.options].sort((a, b) => b.mean - a.mean)) {
        const g = grade(q, actionKey(o.action));
        const league = q.leagueBacked && actionKey(o.action) === actionKey(q.guide);
        md += `| ${optionLabel(q, o.action)} | ${pts(o.mean)} | ${g === 'best' ? 'best' : league ? 'league' : g === 'fine' ? 'close' : ''} |\n`;
      }
    });
  }
  writeFileSync(new URL('../../BIDDING_QUIZ_REVIEW.md', import.meta.url), md);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bank = JSON.parse(readFileSync(new URL('../src/learn/data/bidding-bank.json', import.meta.url), 'utf8')) as BankQuestion[];
  writeReview(bank, 'All the questions were measured again on 27 December 2026 with the current League bots, on 100 to 600 deals each.');
}
