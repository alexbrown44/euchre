// Topics for "Your weak spots": every quiz question and puzzle belongs to one, and your answers
// are counted by topic so the weakest ones can be practised on their own.

import type { Seat } from '../../../engine/src/deal.ts';
import { AFTER_CALL_HEADING, roleOf, type BankQuestion } from './bidding.ts';
import type { PlayQuestion } from './play.ts';
import type { RulesQuestion } from './rulesQuiz.ts';
import type { TopicRecord } from './progress.ts';

export type Area = 'Calling' | 'Card play' | 'Rules';

export interface TopicInfo {
  key: string;
  area: Area;
  name: string;
  /** A guide section heading, or a rules-page section id, for "read about it". */
  guide?: string;
  rules?: string;
  /** Whether there's a quiz round of just this topic. */
  practise: boolean;
}

const T = (key: string, area: Area, name: string, extra: Partial<TopicInfo> = {}): TopicInfo => ({ key, area, name, practise: area !== 'Rules', ...extra });

export const TOPICS: TopicInfo[] = [
  T('bid:r1-left', 'Calling', 'Round one, left of the dealer', { guide: 'Left of dealer' }),
  T('bid:r1-partner', 'Calling', "Round one, dealer's partner (Up and Down)", { guide: "Dealer's partner: Up and Down" }),
  T('bid:r1-right', 'Calling', 'Round one, right of the dealer', { guide: 'Right of dealer' }),
  T('bid:r1-dealer', 'Calling', 'Round one, the dealer picking up', { guide: 'Dealer' }),
  T('bid:r2-defending', 'Calling', 'Round two, left or right of the dealer', { guide: 'Non-dealing team (left and right of dealer): make next, but with 3' }),
  T('bid:r2-partner', 'Calling', "Round two, dealer's partner", { guide: "Dealing team, dealer's partner: against colour (avoid next)" }),
  T('bid:r2-dealer', 'Calling', 'Round two, the dealer last to speak', { guide: 'The dealer, last to speak' }),
  T('bid:benny', 'Calling', 'Going alone after a blind Benny call', { guide: 'The Benny turned up: the blind call' }),
  T('bid:after-call', 'Calling', 'After trumps are made: defending alone, taking over', { guide: AFTER_CALL_HEADING }),
  T('play:opening-lead', 'Card play', 'The opening lead', { guide: "The makers' opening lead" }),
  T('play:later-lead', 'Card play', 'Later leads', { guide: 'Later leads' }),
  T('play:trump-in', 'Card play', 'Out of the suit, an opponent winning: trump in or throw off', { guide: 'Trumping in' }),
  T('play:let-it-go', 'Card play', 'Your partner winning: let it go or take it', { guide: 'Let it go' }),
  T('play:follow', 'Card play', 'Following suit, an opponent winning', { guide: 'Let it go' }),
  T('play:loners', 'Card play', 'Loner hands, either side', { guide: "When you're the loner" }),
  T('rules:r-cards', 'Rules', 'The cards', { rules: 'r-cards' }),
  T('rules:r-deal', 'Rules', 'The deal', { rules: 'r-deal' }),
  T('rules:r-trump', 'Rules', 'Making trumps', { rules: 'r-trump' }),
  T('rules:r-alone', 'Rules', 'Going alone', { rules: 'r-alone' }),
  T('rules:r-play', 'Rules', 'Playing the hand', { rules: 'r-play' }),
  T('rules:r-score', 'Rules', 'Scoring', { rules: 'r-score' }),
  T('rules:r-terms', 'Rules', 'Terms', { rules: 'r-terms' }),
];

export const topicInfo = (key: string): TopicInfo | undefined => TOPICS.find((t) => t.key === key);

export function bidTopic(q: BankQuestion): string {
  if (q.phase === 'bennyAlone') return 'bid:benny';
  if (q.phase === 'afterCall') return 'bid:after-call';
  const role = roleOf(q.seat as Seat, q.dealer as Seat);
  if (q.phase === 'round1') return { left: 'bid:r1-left', dealersPartner: 'bid:r1-partner', right: 'bid:r1-right', dealer: 'bid:r1-dealer' }[role];
  return role === 'dealer' ? 'bid:r2-dealer' : role === 'dealersPartner' ? 'bid:r2-partner' : 'bid:r2-defending';
}

export function playTopic(q: PlayQuestion): string {
  const t = q.topic;
  if (/loner|lone/.test(t)) return 'play:loners';
  if (t.endsWith('opening-lead')) return 'play:opening-lead';
  if (t.endsWith('later-lead')) return 'play:later-lead';
  if (t === 'void-opponent-winning') return 'play:trump-in';
  if (t.endsWith('partner-winning')) return 'play:let-it-go';
  return 'play:follow';
}

export const rulesTopic = (q: RulesQuestion): string => `rules:${q.section}`;

/** Answers needed before a topic's accuracy means much. */
export const ENOUGH = 3;

export interface Row {
  topic: TopicInfo;
  rec: TopicRecord;
  pct: number;
}

/** Topics with enough answers, weakest first (ties: more answers first). */
export function rankTopics(records: Record<string, TopicRecord>): Row[] {
  return TOPICS.flatMap((topic) => {
    const rec = records[topic.key];
    return rec && rec.total >= ENOUGH ? [{ topic, rec, pct: rec.right / rec.total }] : [];
  }).sort((a, b) => a.pct - b.pct || b.rec.total - a.rec.total);
}
