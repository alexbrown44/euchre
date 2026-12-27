// Puts the results of quiz-recheck.ts into the three calling-quiz banks: new averages and margins, the
// guide's answer, and the level, by each bank's own tests (build-bidding-bank.ts, quiz-benny.ts,
// quiz-after-call.ts). Questions that are now too close to call are left out. Lists everything that changes.
// Usage: node experiments/quiz-update.ts <folder>[,<folder with longer re-tests>] [--write]
// Where a question is in both folders the later one is used. Without --write, it only lists the changes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { actionKey, bestOption, CLOSE, grade, guideChoice, guideDiffers, optionLabel, roleOf, seatName, type BankQuestion } from '../../app/src/learn/bidding.ts';

const DIRS = process.argv[2]!.split(',').reverse(), WRITE = process.argv.includes('--write');
const path = (b: string) => new URL(`../../app/src/learn/data/${b}-bank.json`, import.meta.url);
const right = (q: BankQuestion) => q.options.filter((o) => grade(q, actionKey(o.action)) !== 'wrong').map((o) => optionLabel(q, o.action));
const out: Record<string, string[]> = { dropped: [], answer: [], alsoRight: [], level: [], guideNowWrong: [], guideNowRight: [], guideStillWrong: [] };

for (const b of ['bidding', 'benny', 'after-call']) {
  const bank = JSON.parse(readFileSync(path(b), 'utf8')) as BankQuestion[];
  const kept: BankQuestion[] = [];
  for (const old of bank) {
    if (old.situation === 'defend' || old.situation === 'defend-loner') { kept.push(old); continue; }
    const r = JSON.parse(readFileSync(`${DIRS.find((d) => existsSync(`${d}/${old.id}.json`))}/${old.id}.json`, 'utf8')) as { id: string; n: number; options: { mean: number; margin: number }[] };
    if (r.options.length !== old.options.length) throw new Error(`${old.id}: options don't match`);
    const q: BankQuestion = { ...old, options: old.options.map((o, i) => ({ ...o, ...r.options[i]! })), samples: r.n };
    delete q.leagueBacked;
    q.guide = guideChoice(q);
    const where = b === 'benny' ? `named ${q.trump}` : b === 'after-call' ? `${q.situation} in ${q.trump}` : `${q.phase} ${roleOf(q.seat, q.dealer)}`;
    const line = `${old.id} [${where}] ${q.hand.join(' ')} up ${q.upcard}; ${q.history.map((h) => `${seatName(q, h.seat)} ${actionKey(h.action)}`).join(', ')} | ${q.options.map((o, i) => `${optionLabel(q, o.action)} ${old.options[i]!.mean.toFixed(2)}->${o.mean.toFixed(2)}±${o.margin.toFixed(2)}`).join('; ')} | guide ${optionLabel(q, q.guide)}${old.leagueBacked ? ' LEAGUE-BACKED' : ''}`;
    const best = bestOption(q), others = q.options.filter((o) => o !== best);
    const second = best.mean - Math.max(...others.map((o) => o.mean));
    const wrong = q.options.filter((o) => grade(q, actionKey(o.action)) === 'wrong');
    const tooClose = !wrong.length || best.mean - Math.max(...wrong.map((o) => o.mean)) < CLOSE;
    if (tooClose) { out.dropped!.push(line); continue; }
    const guideRight = grade(q, actionKey(q.guide)) !== 'wrong';
    if (old.leagueBacked && !guideRight) q.leagueBacked = true;
    if (!q.options.some((o) => grade(q, actionKey(o.action)) === 'wrong')) { out.dropped!.push(`${line} (every choice right)`); continue; }
    // A Starter question has one right answer, clearly ahead, and the guide gives it. The Benny's
    // Starters are one per kind of hand, so none is added there: a question can only move up a level.
    q.level = b === 'benny' ? (old.level === 'beginner' && guideRight && second >= 1.25 ? 'beginner' : 'seasoned')
      : q.options.length - wrong.length === 1 && second >= 0.4 && guideRight ? 'beginner' : 'seasoned';
    const was = right(old), now = right(q);
    const oldBest = optionLabel(old, bestOption(old).action), newBest = optionLabel(q, best.action);
    if (oldBest !== newBest) out.answer!.push(`${was.includes(newBest) && now.includes(oldBest) ? 'BOTH STILL RIGHT ' : ''}${line}`);
    else if (was.join() !== now.join()) out.alsoRight!.push(`${old.id}: right was ${was.join(' / ')}, now ${now.join(' / ')}`);
    if (q.level !== old.level) out.level!.push(`${old.id}: ${old.level} -> ${q.level}`);
    if (guideDiffers(q) && !guideDiffers(old)) out.guideNowWrong!.push(line);
    if (!guideDiffers(q) && guideDiffers(old)) out.guideNowRight!.push(line);
    if (guideDiffers(q) && guideDiffers(old)) out.guideStillWrong!.push(line);
    kept.push(q);
  }
  if (b === 'bidding') kept.sort((x, y) => (x.level === y.level ? x.id.localeCompare(y.id) : x.level === 'beginner' ? -1 : 1));
  const n = (l: string) => kept.filter((q) => q.level === l);
  const passes = (l: string) => n(l).filter((q) => bestOption(q).action.type === 'pass').length;
  console.log(`${b}: ${bank.length} -> ${kept.length}; Starter ${n('beginner').length} (${passes('beginner')} passes), Seasoned ${n('seasoned').length} (${passes('seasoned')} passes); guide agrees ${kept.filter((q) => !guideDiffers(q)).length}`);
  if (WRITE) writeFileSync(path(b), b === 'bidding' ? JSON.stringify(kept) : JSON.stringify(kept, null, 1) + '\n');
}
for (const [k, v] of Object.entries(out)) console.log(`\n== ${k}: ${v.length}\n${v.join('\n')}`);
