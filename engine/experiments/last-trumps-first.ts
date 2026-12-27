// Makers on lead, nobody else can hold a trump, holding trumps and outside cards: lead the trumps first, or go
// outside first (a sure winner if there is one, else the best card)? Alex's question, 27 Dec 2026.
// The app's bots call; Regular bots play up to that point, then bots of the chosen level finish the hand both ways.
// 'own' counts what the bots choose for themselves there.
//
// Usage: node experiments/last-trumps-first.ts [seconds] [shard] [medium|hard] [own|short]
import { isTrump, trumpRank } from '../src/cards.ts';
import { dealHand, teamOf, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { finishHand, bidView, type Agent, type PlayView, type Score } from '../src/game.ts';
import { applyBidAction, startBidding } from '../src/bidding.ts';
import { isBoss, knowledgeOf, unseenTrumpCount } from '../src/bots/knowledge.ts';
import { ruleBot } from '../src/bots/ruleBot.ts';
import { makeBot } from '../../app/src/game/bots.ts';
const SECONDS = Number(process.argv[2]), SHARD = Number(process.argv[3]), LEVEL = process.argv[4] as 'medium' | 'hard';
// 'short': only hands where the makers' tricks and these trumps come to fewer than three.
const SHORT = process.argv[5] === 'short';
const reg = ruleBot(), rng = createRng(91_000 + SHARD * 7919), end = Date.now() + SECONDS * 1000, T: Record<string, number[]> = {};
const plain = 'A K Q J 10 9'.split(' ');
let deals = 0; const own = { trump: 0, outside: 0 };
const add = (k: string, d: number, x: number, y: number) => { const t = (T[k] ??= [0, 0, 0, 0, 0, 0, 0, 0, 0]); t[0]!++; t[1]! += d; t[2]! += d * d; t[3]! += x; t[4]! += y; t[5]! += +(x < 3); t[6]! += +(y < 3); t[7]! += +(x === 5); t[8]! += +(y === 5); };
for (; Date.now() < end; deals++) {
  const deal = dealHand((deals % 4) as Seat, rng), score: Score = [0, 0];
  let b = startBidding(deal); while (b.turn !== null) b = applyBidAction(b, reg.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  let kind = '';
  let started = false;
  const run = (mode: 'trump' | 'outside' | 'own') => (started = false, finishHand(b, [0, 1, 2, 3].map((i): Agent => {
    const bot = makeBot(LEVEL, SHARD * 1e7 + deals * 10 + i);
    return { ...bot, play: (v: PlayView) => {
      if (v.current.plays.length === 0 && v.tricks.length > 0 && teamOf(v.seat) === v.makerTeam && v.loneDefender === null) {
        const k = knowledgeOf(v), tr = v.legal.filter((c) => isTrump(c, v.trump)), out = v.legal.filter((c) => !isTrump(c, v.trump));
        if (tr.length && out.length && unseenTrumpCount(k, v.trump) === 0 && (!SHORT || v.tricks.filter((t) => t.winner !== null && teamOf(t.winner) === v.makerTeam).length + tr.length < 3)) {
          const sure = out.filter((c) => isBoss(c, k, v.trump));
          started = true;
          if (!kind) kind = `${v.makerLoner !== null ? 'alone' : 'together'} | ${sure.length === out.length ? 'all outside cards sure' : sure.length ? 'some sure' : 'none sure'} | trick ${v.tricks.length + 1}, ${tr.length}T ${out.length}o, won ${v.tricks.filter((t) => t.winner !== null && teamOf(t.winner) === v.makerTeam).length}`;
          if (mode === 'trump') return tr.reduce((a, c) => (trumpRank(c, v.trump) > trumpRank(a, v.trump) ? c : a));
          if (mode === 'outside') { const from = sure.length ? sure : out; return from.reduce((a, c) => (plain.indexOf((c as any).rank) < plain.indexOf((a as any).rank) ? c : a)); }
          const c = bot.play(v); own[isTrump(c, v.trump) ? 'trump' : 'outside']++; return c;
        }
      }
      return started ? bot.play(v) : reg.play(v);
    } };
  }), score, 10));
  const A = run('trump'); if (!kind) continue;
  const B = run('outside'); if (process.argv[5] === 'own') run('own');
  const net = (h: typeof A) => (h.result ? (h.result.team === teamOf(b.maker!) ? 1 : -1) * h.result.points : 0);
  const d = net(A) - net(B), [p, s] = kind.split(' | ');
  for (const k of ['ALL', p!, `${p} | ${s}`, kind]) add(k, d, A.makerTricks, B.makerTricks);
}
console.log(JSON.stringify({ deals, own, T }));
