// Adds how trumps were made to each line from defend-alone-three.ts, by dealing and bidding the same
// deals again: 'benny' (Benny turned up, a blind call), 'up' (ordered or picked up) or 'named' (round two).
// Usage: node experiments/defend-alone-three-how.ts in.jsonl > out.jsonl
import { readFileSync } from 'node:fs';
import { dealHand, type Seat } from '../src/deal.ts';
import { createRng } from '../src/rng.ts';
import { applyBidAction, startBidding } from '../src/bidding.ts';
import { bidView } from '../src/game.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const rows = readFileSync(process.argv[2]!, 'utf8').split('\n').filter((l) => l.endsWith('}')).map((l) => JSON.parse(l));
const rng = createRng(27_122_100 + rows[0].shard * 7919);
const bidders = [0, 1, 2, 3].map((k) => makeBot('medium', k + 1));
let deals = -1, how = '', trump = '', out = '';
for (const r of rows) {
  while (deals < r.id) {
    deals++;
    const deal = dealHand((deals % 4) as Seat, rng);
    if (deals < r.id) continue;
    let s = startBidding(deal);
    while (s.turn !== null && s.trump === null) s = applyBidAction(s, bidders[s.turn]!.bid(bidView(s, s.turn, [0, 0], 10)));
    trump = s.trump!;
    how = deal.upcard.kind === 'benny' ? 'benny' : s.history.some((e) => e.action.type === 'orderUp') ? 'up' : 'named';
  }
  if (trump !== r.trump) throw new Error(`deal ${r.id} did not match`);
  out += JSON.stringify({ ...r, how }) + '\n';
}
process.stdout.write(out);
