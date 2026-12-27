// Re-runs the calling quiz's questions with today's League bots (27 Dec 2026). The banks were made with
// an earlier Monte Carlo bot that didn't use the calls to work out who holds what.
//
// As when the questions were made: the hidden cards are redealt, keeping redeals where league-style
// callers make the same calls (your own calls aren't checked: they say nothing about the hidden cards),
// and every choice is played out on the same redeals. The other players call like the league, you call
// like the guide, and all four play their cards as League bots. Choices that fall far behind stop early:
// after at least 100 redeals, once they trail by 0.4 points and 4 standard errors.
//
// Several copies can run at once: each claims a question by creating its file in the folder.
// Usage: node experiments/quiz-recheck.ts <folder> [samples=300] [id,id,...]
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { BENNY, cardId, parseCard, sameCard, type Card } from '../src/cards.ts';
import { newDeck } from '../src/deck.ts';
import { applyBidAction, startBidding, type BidAction, type BiddingState } from '../src/bidding.ts';
import { bidView, finishHand, type Agent } from '../src/game.ts';
import { teamOf, type Deal } from '../src/deal.ts';
import { createRng, shuffle } from '../src/rng.ts';
import { DEFAULT_PARAMS, LEAGUE_RULE_PARAMS, ruleBot } from '../src/bots/ruleBot.ts';
import { makeBot } from '../../app/src/game/bots.ts';
import type { BankQuestion } from '../../app/src/learn/bidding.ts';

const DIR = process.argv[2]!, SAMPLES = Number(process.argv[3] ?? 300), ONLY = process.argv[4]?.split(',');
const MAX_TRIES = 1_000_000;
mkdirSync(DIR, { recursive: true });
const bank = ['bidding', 'benny', 'after-call']
  .flatMap((b) => JSON.parse(readFileSync(new URL(`../../app/src/learn/data/${b}-bank.json`, import.meta.url), 'utf8')) as BankQuestion[])
  .filter((q) => (ONLY ? ONLY.includes(q.id) : q.situation !== 'defend' && q.situation !== 'defend-loner')); // those were re-run for Finding 23
const league = ruleBot(LEAGUE_RULE_PARAMS), guide = ruleBot(DEFAULT_PARAMS);
const key = (a: BidAction) => JSON.stringify(a);

for (const [index, q] of bank.entries()) {
  const file = `${DIR}/${q.id}.json`;
  try { closeSync(openSync(file, 'wx')); } catch { continue; } // someone else has it
  const up = parseCard(q.upcard), benny = q.phase === 'bennyAlone';
  const held: Card[] = q.hand.map(parseCard);
  // After a blind call you've picked up the Benny and discarded: the dealt hand is what you had before.
  const dealt = benny ? [...held, parseCard(q.discard!)].filter((c) => !sameCard(c, BENNY)) : held;
  const known = new Set([...dealt.map(cardId), q.upcard]);
  const rest = newDeck().filter((c) => !known.has(cardId(c)));
  const rng = createRng(27_124_000 + index * 101);
  const pts: number[][] = q.options.map(() => []);
  let live = q.options.map((_, i) => i), leader = 0, n = 0, tries = 0;
  const gapTo = (i: number, j: number) => { // j's lead over i, on the redeals both played
    const k = Math.min(pts[i]!.length, pts[j]!.length);
    let m = 0, sq = 0;
    for (let x = 0; x < k; x++) { const d = pts[j]![x]! - pts[i]![x]!; m += d; sq += d * d; }
    m /= k;
    return { gap: m, se: Math.sqrt(Math.max(0, sq / k - m * m) / Math.max(1, k - 1)) };
  };
  const findLeader = () => live.reduce((a, b) => (gapTo(a, b).gap > 0 ? b : a));
  while (n < SAMPLES && live.length > 1 && tries++ < MAX_TRIES) {
    const r = shuffle(rest, rng), hands: Card[][] = [];
    let k = 0;
    for (let s = 0; s < 4; s++) hands[s] = s === q.seat ? dealt : r.slice(k, (k += 5));
    const deal: Deal = { dealer: q.dealer, hands, upcard: up, kitty: [up, ...r.slice(k, k + 4)] };
    let b: BiddingState | null = startBidding(deal);
    for (const e of q.history) {
      if (e.seat !== q.seat && key(league.bid(bidView(b!, e.seat, [0, 0], 10))) !== key(e.action)) { b = null; break; }
      b = applyBidAction(b!, e.action);
    }
    if (!b) continue;
    if (benny) b = applyBidAction(b, { type: 'discard', card: parseCard(q.discard!) });
    if (b.turn !== q.seat) throw new Error(`${q.id}: not your turn`);
    n++;
    for (const i of live) {
      const bots: Agent[] = [0, 1, 2, 3].map((s) => {
        const play = makeBot('hard', index * 1_000_000 + n * 10 + s), call = s === q.seat ? guide : league;
        return { name: 'League', bid: (v) => call.bid(v), play: (v) => play.play(v) };
      });
      const h = finishHand(applyBidAction(b, q.options[i]!.action), bots, [0, 0], 10);
      pts[i]!.push(!h.result ? 0 : (h.result.team === teamOf(q.seat) ? 1 : -1) * h.result.points);
    }
    if (n >= 100 && n % 25 === 0) {
      leader = findLeader();
      live = live.filter((i) => { if (i === leader) return true; const { gap, se } = gapTo(i, leader); return !(gap > 0.4 && gap > 4 * se); });
    }
  }
  if (n < 100) { writeFileSync(file, JSON.stringify({ id: q.id, stuck: true, n, tries })); console.log(q.id, 'STUCK', n, tries); continue; }
  leader = findLeader();
  const top = pts[leader]!.reduce((a, c) => a + c, 0) / pts[leader]!.length;
  const out = q.options.map((_, i) => {
    if (i === leader) return { mean: Number(top.toFixed(3)), margin: 0 };
    const { gap, se } = gapTo(i, leader);
    return { mean: Number((top - gap).toFixed(3)), margin: Number((2 * se).toFixed(3)) };
  });
  writeFileSync(file, JSON.stringify({ id: q.id, n, options: out }));
  console.log(q.id, n, out.map((o) => o.mean).join(' '));
}
