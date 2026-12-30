// Your partner has trumped in on an off-suit lead and is winning (Alex, 30 Dec 2026). Is anyone ever left to play
// after you? And when you're out of the suit too, do the bots throw off, or trump their own partner?
// Usage: node experiments/partners-trump.ts [seconds=45] [shard=0]
import { cardLabel, effectiveSuit, isTrump, type Card } from '../src/cards.ts';
import { chooseFirstDealer, dealHand, partnerOf } from '../src/deal.ts';
import { applyBidAction, contractOf, startBidding } from '../src/bidding.ts';
import { applyPlay, startPlay } from '../src/play.ts';
import { bidView, playView, type Score } from '../src/game.ts';
import { createRng } from '../src/rng.ts';
import { partnerIsWinning, wouldWinNow } from '../src/bots/knowledge.ts';
import { makeBot } from '../../app/src/game/bots.ts';

const SECONDS = Number(process.argv[2] ?? 45), SHARD = Number(process.argv[3] ?? 0);
const score: Score = [0, 0];
const counts: Record<string, number> = {};
const count = (k: string) => { counts[k] = (counts[k] ?? 0) + 1; };
const examples: string[] = [];
const regular = makeBot('medium', 1);
const rng = createRng(30_122_700 + SHARD * 7919);
const end = Date.now() + SECONDS * 1000;
let hands = 0;
for (; Date.now() < end; hands++) {
  const deal = dealHand(chooseFirstDealer(rng), rng);
  let b = startBidding(deal);
  while (b.turn !== null) b = applyBidAction(b, regular.bid(bidView(b, b.turn, score, 10)));
  if (b.phase === 'thrownIn') continue;
  let play = startPlay(contractOf(b), deal.dealer);
  while (play.turn !== null) {
    const v = playView(play, play.turn, score, 10, deal.upcard, b.history);
    const first = v.current.plays[0]?.card, partners = v.current.plays.find((p) => p.seat === partnerOf(v.seat))?.card;
    if (first && partners && effectiveSuit(first, v.trump) !== v.trump && isTrump(partners, v.trump) && partnerIsWinning(v)) {
      const left = 4 - v.sittingOut.length - v.current.plays.length - 1;
      count(`players still to come: ${left}`);
      const beats = (c: Card) => isTrump(c, v.trump) && wouldWinNow(v, c);
      if (v.legal.some(beats) && v.legal.some((c) => !isTrump(c, v.trump))) {
        for (const [name, bot] of [['Easy', makeBot('easy', hands)], ['Regular', regular], ['League', makeBot('hard', hands)]] as const) {
          const c = bot.play(v);
          count(`${name}: ${beats(c) ? "beats partner's trump" : isTrump(c, v.trump) ? 'throws a lower trump' : 'throws an outside card'}`);
          if (name === 'League' && beats(c) && examples.length < 3)
            examples.push(`trick ${v.tricks.length + 1}, won ${v.tricksWon.join('-')}, trump ${v.trump}, hand ${v.hand.map(cardLabel).join(' ')}, table ${v.current.plays.map((p) => cardLabel(p.card)).join(' ')}, played ${cardLabel(c)}`);
        }
      }
    }
    play = applyPlay(play, regular.play(v));
  }
}
console.log(JSON.stringify({ hands, counts, examples }));
