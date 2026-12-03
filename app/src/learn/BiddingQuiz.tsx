// "Would you call?": real bidding spots, marked against the simulator's measured best choice.
import { useMemo, useState } from 'react';
import { cardLabel, parseCard, sortHand, SUIT_NAME, SUIT_SYMBOL } from '../../../engine/src/cards.ts';
import type { Seat } from '../../../engine/src/deal.ts';
import bank from './data/bidding-bank.json';
import bennyBank from './data/benny-bank.json';
import afterCallBank from './data/after-call-bank.json';
import {
  actionKey, afterCallPlayers, afterCallQuestion, bestOption, cards, describeHand, grade, guideDiffers, guideHeading, guideRule, optionLabel, whyTheyDiffer, pts, ROLE_TEXT, roleOf, saidLabel, seatName,
  type BankQuestion, type Grade, type Level,
} from './bidding.ts';
import { guideAnchor } from './guideDoc.ts';
import { getRecord, getSeen, markSeen, recordAnswer, recordRound } from './progress.ts';
import { bidTopic, topicInfo } from './topics.ts';
import { QuizEnd, QuizFrame } from './QuizFrame.tsx';
import { CardView } from '../ui/CardView.tsx';
import { SuitText } from './SuitText.tsx';

/**
 * Calling spots, plus going alone after a blind call on a turned-up Benny (Finding 19), plus going
 * alone after trumps are made: defending alone, taking over (engine/experiments/quiz-after-call.ts).
 */
const BANK = [...(bank as unknown as BankQuestion[]), ...(bennyBank as unknown as BankQuestion[]), ...(afterCallBank as unknown as BankQuestion[])];
const ROUND = 10;
/** A level round always includes a couple of after-call questions, so going alone isn't missed. */
const AFTER_CALL_PER_ROUND = 2;

function pickRound(level: Level, topic?: string): BankQuestion[] {
  const pool = BANK.filter((q) => (topic ? bidTopic(q) === topic : q.level === level));
  const seen = getSeen();
  const shuffle = (xs: BankQuestion[]) => xs.map((q) => [Math.random(), q] as const).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  // Questions you haven't answered yet come first.
  const fresh = (xs: BankQuestion[]) => [...shuffle(xs.filter((q) => !seen.has(q.id))), ...shuffle(xs.filter((q) => seen.has(q.id)))];
  if (topic) return fresh(pool).slice(0, ROUND);
  // One "defend alone?" (the after-call choice that's often a yes) and one of the others.
  const isDefend = (q: BankQuestion) => q.situation === 'defend' || q.situation === 'defend-loner';
  const ac = pool.filter((q) => q.phase === 'afterCall');
  const after = [...fresh(ac.filter(isDefend)).slice(0, 1), ...fresh(ac.filter((q) => !isDefend(q))).slice(0, AFTER_CALL_PER_ROUND - 1)];
  const rest = fresh(pool.filter((q) => q.phase !== 'afterCall')).slice(0, ROUND - after.length);
  return shuffle([...rest, ...after]);
}

const VERDICT: Record<Grade, string> = {
  best: 'Best choice.',
  fine: 'Fine: as good as the best, near enough.',
  wrong: 'Not the best here.',
};

export function BiddingQuiz({ level, topic, onBack, onGuide }: { level: Level; topic?: string; onBack: () => void; onGuide: (anchor: string) => void }) {
  const quizId = level === 'beginner' ? 'bidding-beginner' : 'bidding';
  const [round, setRound] = useState(() => pickRound(level, topic));
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getRecord(quizId));
  const done = index >= round.length;
  const q = round[index];

  const choose = (key: string) => {
    if (chosen || !q) return;
    setChosen(key);
    if (grade(q, key) !== 'wrong') setScore((s) => s + 1);
    recordAnswer(bidTopic(q), grade(q, key) !== 'wrong');
  };
  const next = () => {
    if (q) markSeen([q.id]);
    setChosen(null);
    const n = index + 1;
    if (n >= round.length && !topic) setBest(recordRound(quizId, score, round.length));
    setIndex(n);
  };
  const again = () => {
    setRound(pickRound(level, topic));
    setIndex(0);
    setChosen(null);
    setScore(0);
  };

  const tag = !topic && level === 'beginner' ? 'Starter' : undefined;
  const title = topic ? `Practise: ${topicInfo(topic)?.name ?? 'calling'}` : 'Would you call?';
  if (round.length === 0) {
    return (
      <QuizFrame title={title} tag={tag} index={0} total={1} score={0} onBack={onBack}>
        <p className="rules-lead">No questions yet.</p>
      </QuizFrame>
    );
  }
  return (
    <QuizFrame title={title} tag={tag} index={index} total={round.length} score={score} onBack={onBack}>
      {done ? (
        <QuizEnd score={score} total={round.length} best={best} onAgain={again} onBack={onBack} />
      ) : (
        <Question key={q!.id} q={q!} chosen={chosen} onChoose={choose} onNext={next} onGuide={onGuide} last={index + 1 >= round.length} />
      )}
    </QuizFrame>
  );
}

function Question({ q, chosen, onChoose, onNext, onGuide, last }: {
  q: BankQuestion;
  chosen: string | null;
  onChoose: (key: string) => void;
  onNext: () => void;
  onGuide: (anchor: string) => void;
  last: boolean;
}) {
  const hand = useMemo(() => sortHand(cards(q.hand), q.trump ?? null), [q]);
  const benny = q.phase === 'bennyAlone';
  const up = cards([q.upcard])[0]!;
  const role = roleOf(q.seat, q.dealer);
  const dealerName = seatName(q, q.dealer);
  const afterCall = q.phase === 'afterCall';
  // After-call questions record each call's round; the older banks are all one round.
  const inRound2 = q.phase === 'round2' || (afterCall && q.history.some((h) => h.phase === 'round2'));
  const round1 = afterCall ? q.history.filter((h) => h.phase === 'round1') : q.history.slice(0, q.phase === 'round2' ? 4 : q.history.length);
  const round2 = afterCall ? q.history.filter((h) => h.phase === 'round2') : q.phase === 'round2' ? q.history.slice(4) : [];
  const sinceCall = afterCall ? q.history.filter((h) => h.phase === 'afterCall') : [];
  const best = bestOption(q);
  const sorted = [...q.options].sort((a, b) => b.mean - a.mean);
  const g = chosen ? grade(q, chosen) : null;
  const heading = guideHeading(q);
  const anchor = guideAnchor(heading);
  const guideKey = actionKey(q.guide);
  const guideGrade = grade(q, guideKey);
  const guideOpt = q.options.find((o) => actionKey(o.action) === guideKey);
  /** You chose the guide's answer on a hand where league players back it over the simulator. */
  const leagueAnswer = !!q.leagueBacked && chosen === guideKey;

  const calls = (hs: { seat: Seat; action: BankQuestion['guide'] }[]) =>
    hs.length === 0 ? <span className="hint">Nobody has spoken yet.</span> : hs.map((h, i) => (
      <span key={i} className="quiz-call">
        <strong>{seatName(q, h.seat)}:</strong>{' '}
        {h.action.type === 'orderUp' && roleOf(h.seat, q.dealer) === 'dealersPartner'
          ? 'Up and Down'
          : h.action.type === 'goAlone' && afterCall
          ? (h.seat - afterCallPlayers(q).maker + 4) % 2 ? 'Defends alone ("Drop")' : 'Takes over, alone ("Drop")'
          : saidLabel(h.action)}
      </span>
    ));

  return (
    <section className="quiz-q bid-q">
      <div className="bid-situation">
        <p>
          <strong>{dealerName === 'You' ? 'You are the dealer.' : `${dealerName} is the dealer.`}</strong>{' '}
          {dealerName !== 'You' && <>You are {ROLE_TEXT[role]}.</>} Score 0–0, game to 10.
        </p>
        <div className="bid-table">
          <div className="bid-upcard">
            <CardView card={up} size="table" dimmed={inRound2} />
            <span>{inRound2 ? 'turned down' : 'turned up'}</span>
          </div>
          <div className="bid-calls">
            {benny && q.trump ? (
              <>
                <p className="bid-round">
                  The Benny was turned up, so you named trumps blind, before looking at your cards:{' '}
                  <strong>
                    <SuitText text={`${SUIT_NAME[q.trump]} ${SUIT_SYMBOL[q.trump]}`} />
                  </strong>
                  .
                </p>
                <p className="bid-round">
                  You picked up your hand and the Benny{q.discard && <>, and discarded the <SuitText text={cardLabel(parseCard(q.discard))} /> face down</>}.
                </p>
              </>
            ) : afterCall ? (
              <>
                {inRound2 ? (
                  <>
                    <p className="bid-round">Round one: everyone passed. Round two:</p>
                    <div className="quiz-calls">{calls(round2)}</div>
                  </>
                ) : (
                  <>
                    <p className="bid-round">Round one:</p>
                    <div className="quiz-calls">{calls(round1)}</div>
                  </>
                )}
                <p className="bid-round">
                  Trumps:{' '}
                  <strong>
                    <SuitText text={`${SUIT_NAME[q.trump!]} ${SUIT_SYMBOL[q.trump!]}`} />
                  </strong>
                  . Anyone who hasn't spoken yet may still go alone.
                </p>
                {sinceCall.length > 0 && (
                  <>
                    <p className="bid-round">Since then:</p>
                    <div className="quiz-calls">{calls(sinceCall)}</div>
                  </>
                )}
              </>
            ) : q.phase === 'round2' ? (
              <>
                <p className="bid-round">Round one: everyone passed.</p>
                <p className="bid-round">Round two so far:</p>
                <div className="quiz-calls">{calls(round2)}</div>
              </>
            ) : (
              <>
                <p className="bid-round">Round one so far:</p>
                <div className="quiz-calls">{calls(round1)}</div>
              </>
            )}
          </div>
        </div>
        <p className="quiz-question">
          {benny
            ? 'Now you can see your cards. Go alone, or keep your partner?'
            : afterCall
            ? <SuitText text={afterCallQuestion(q)} />
            : q.phase === 'round1'
            ? role === 'dealer'
              ? 'Everyone has passed to you. Pick it up, or pass?'
              : 'Your call. Order it up, or pass?'
            : `Your call. Name a suit (not ${SUIT_NAME[up.kind === 'suited' ? up.suit : 'S'].toLowerCase()}), or pass?`}
        </p>
      </div>

      <div className="hand quiz-hand" aria-label="Your hand">
        {hand.map((c, i) => (
          <CardView key={i} card={c} size="hand" />
        ))}
      </div>

      <div className={`quiz-options ${q.phase === 'round2' ? 'quiz-options-grid' : ''}`}>
        {q.options.map((o) => {
          const key = actionKey(o.action);
          const gr = chosen ? grade(q, key) : null;
          const state = !chosen ? '' : key === chosen ? (gr === 'wrong' ? 'quiz-wrong' : 'quiz-right') : gr === 'best' ? 'quiz-right' : 'quiz-faded';
          return (
            <button key={key} type="button" className={`quiz-option ${state} ${o.action.type === 'pass' ? 'quiz-option-pass' : ''}`} onClick={() => onChoose(key)} disabled={!!chosen && key !== chosen && gr !== 'best'}>
              {optionLabel(q, o.action)}
            </button>
          );
        })}
      </div>

      {chosen && g && (
        <div className={`quiz-feedback ${g === 'wrong' ? 'no' : 'ok'}`} role="status">
          <p>
            {leagueAnswer ? (
              <>
                <strong>Right: league players back this one.</strong> The simulator prefers <strong>{optionLabel(q, best.action)}</strong>, but an experienced league player reviewed this hand and would play it your way, as the guide's rule of thumb does.
              </>
            ) : (
              <>
                <strong>{VERDICT[g]}</strong> {g !== 'best' && <>The best choice is <strong>{optionLabel(q, best.action)}</strong>.</>}
              </>
            )}
          </p>
          {describeHand(q).map((line) => (
            <p key={line} className="bid-hand-note"><SuitText text={line} /></p>
          ))}
          <table className="bid-results">
            <caption>Average points per hand for your team</caption>
            <tbody>
              {sorted.map((o) => {
                const key = actionKey(o.action);
                const gr = grade(q, key);
                return (
                  <tr key={key} className={key === chosen ? 'bid-chosen' : ''}>
                    <td>
                      {optionLabel(q, o.action)}
                      {key === chosen && <span className="bid-you"> your choice</span>}
                    </td>
                    <td className="num">{pts(o.mean)}</td>
                    <td className="bid-mark">{gr === 'best' ? '✔ best' : q.leagueBacked && key === guideKey ? '✔ league' : gr === 'fine' ? '≈ close' : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {guideDiffers(q) ? (
            <div className="bid-views">
              <h3>Two views on this hand</h3>
              <div className="bid-view">
                <p className="bid-view-label">The guide's rule of thumb</p>
                <p>
                  <SuitText text={guideRule(q)} />
                </p>
                <p>
                  For this hand it points to <strong>{optionLabel(q, q.guide)}</strong>
                  {guideOpt && <> ({pts(guideOpt.mean)} points a hand)</>}.
                </p>
                {q.leagueBacked && <p>League players back this choice, so it counts as right here too.</p>}
              </div>
              <div className="bid-view">
                <p className="bid-view-label">The simulator, for this exact hand</p>
                <p>
                  <strong>{optionLabel(q, best.action)}</strong> ({pts(best.mean)} points a hand)
                  {guideOpt && <>, {pts(best.mean - guideOpt.mean).replace('+', '')} more than the rule's choice</>}.
                </p>
              </div>
              <p className="bid-view-label">Why they can differ</p>
              <ul className="bid-why">
                {whyTheyDiffer(q).map((r) => (
                  <li key={r}>
                    <SuitText text={r} />
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="bid-guide-note">
              The guide's rule of thumb says <strong>{optionLabel(q, q.guide)}</strong>
              {guideGrade === 'fine' && actionKey(best.action) !== guideKey ? ', which is about as good here.' : ', which is right here.'}
            </p>
          )}
          <details className="hint bid-method">
            <summary>How we worked this out</summary>
            <p>
              Measured by dealing the hidden cards {q.samples} different ways{benny ? '' : ' (keeping only deals that fit the calls so far)'} and playing
              each choice out. Choices too close to the best to tell apart (within 0.05 points a hand, or within the measuring error) count as right.
            </p>
          </details>
          <div className="quiz-feedback-actions">
            {anchor && (
              <button type="button" className="btn btn-small" onClick={() => onGuide(anchor)}>
                Guide: {heading.replace(/ \(.*\)$/, '').replace(/^\d+\. /, '')}
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={onNext}>
              {last ? 'See your score' : 'Next question'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

