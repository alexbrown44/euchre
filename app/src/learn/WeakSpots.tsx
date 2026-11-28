// "Your weak spots": how often you get each kind of decision right in the quizzes and puzzles,
// weakest first, with a round of just that topic to practise.
import { useState } from 'react';
import bank from './data/bidding-bank.json';
import bennyBank from './data/benny-bank.json';
import playBank from './data/play-bank.json';
import type { BankQuestion } from './bidding.ts';
import type { PlayQuestion } from './play.ts';
import { guideAnchor } from './guideDoc.ts';
import { getTopicRecords, resetTopics } from './progress.ts';
import { bidTopic, ENOUGH, playTopic, rankTopics, TOPICS, type Area, type TopicInfo } from './topics.ts';

/** Questions available for each practisable topic. */
const AVAILABLE = new Map<string, number>();
for (const q of [...(bank as unknown as BankQuestion[]), ...(bennyBank as unknown as BankQuestion[])]) AVAILABLE.set(bidTopic(q), (AVAILABLE.get(bidTopic(q)) ?? 0) + 1);
for (const q of playBank as unknown as PlayQuestion[]) AVAILABLE.set(playTopic(q), (AVAILABLE.get(playTopic(q)) ?? 0) + 1);

const AREAS: { area: Area; quiz: string; route: string }[] = [
  { area: 'Calling', quiz: 'Would you call?', route: 'quiz/bidding' },
  { area: 'Card play', quiz: 'What would you play?', route: 'quiz/play' },
  { area: 'Rules', quiz: 'the rules quiz', route: 'quiz/rules' },
];

export function WeakSpots({ onBack, onGo }: { onBack: () => void; onGo: (route: string) => void }) {
  const [records, setRecords] = useState(getTopicRecords);
  const ranked = rankTopics(records);
  const weakest = ranked.find((r) => r.pct < 0.8);
  const answered = Object.values(records).reduce((a, r) => a + r.total, 0);

  const practise = (t: TopicInfo) => onGo(`quiz/topic/${t.key}`);
  const read = (t: TopicInfo) => {
    if (t.rules) return onGo(`rules/${t.rules}`);
    const a = t.guide ? guideAnchor(t.guide) : null;
    if (a) onGo(`guide/${a}`);
  };

  return (
    <main className="rules weak">
      <header className="rules-bar">
        <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h1>Your weak spots</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h2>Know what to practise</h2>
          <p>How often you get each kind of decision right in the quizzes and puzzles.</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      {answered === 0 ? (
        <section className="weak-empty">
          <p className="rules-lead">
            Nothing here yet. Every answer you give in the quizzes and puzzles is counted by topic, so after a few rounds this page
            shows where you go wrong most, and lets you practise just that.
          </p>
          <div className="weak-start">
            {AREAS.map((a) => (
              <button key={a.area} type="button" className="btn" onClick={() => onGo(a.route)}>
                Start with {a.quiz}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          {weakest ? (
            <section className="weak-focus">
              <p className="weak-focus-label">Practise next</p>
              <h2>{weakest.topic.name}</h2>
              <p>
                {weakest.rec.right} of {weakest.rec.total} right so far ({Math.round(weakest.pct * 100)}%).
              </p>
              <div className="weak-actions">
                {weakest.topic.practise && (AVAILABLE.get(weakest.topic.key) ?? 0) > 0 ? (
                  <button type="button" className="btn btn-primary" onClick={() => practise(weakest.topic)}>
                    Practise this
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => onGo('quiz/rules')}>
                    Take the rules quiz
                  </button>
                )}
                <button type="button" className="btn" onClick={() => read(weakest.topic)}>
                  {weakest.topic.rules ? 'Read the rule' : 'Read the guide'}
                </button>
              </div>
            </section>
          ) : (
            ranked.length > 0 && <p className="rules-lead">No weak spots: you get at least 4 in 5 right in every topic you&apos;ve tried. Try the seasoned quizzes for closer calls.</p>
          )}

          {AREAS.map(({ area, quiz, route }) => {
            const topics = TOPICS.filter((t) => t.area === area);
            const tried = topics.filter((t) => records[t.key]);
            return (
              <section key={area} className="weak-area">
                <h2>{area}</h2>
                {tried.length === 0 ? (
                  <p className="hint">
                    No answers yet.{' '}
                    <button type="button" className="link-button" onClick={() => onGo(route)}>
                      Try {quiz}
                    </button>
                  </p>
                ) : (
                  <ul className="weak-list">
                    {[...tried]
                      .sort((a, b) => {
                        const ra = records[a.key]!, rb = records[b.key]!;
                        const ea = ra.total >= ENOUGH, eb = rb.total >= ENOUGH;
                        if (ea !== eb) return ea ? -1 : 1;
                        return ra.right / ra.total - rb.right / rb.total;
                      })
                      .map((t) => {
                        const r = records[t.key]!;
                        const pct = r.right / r.total;
                        const level = r.total < ENOUGH ? 'few' : pct < 0.6 ? 'weak' : pct < 0.8 ? 'fair' : 'good';
                        const canPractise = t.practise && (AVAILABLE.get(t.key) ?? 0) > 0;
                        return (
                          <li key={t.key} className={`weak-row weak-${level}`}>
                            <div className="weak-row-head">
                              <span className="weak-name">{t.name}</span>
                              <span className="weak-score">
                                {r.right}/{r.total}
                              </span>
                            </div>
                            <div className="weak-bar" aria-hidden="true">
                              <div style={{ width: `${Math.round(pct * 100)}%` }} />
                            </div>
                            <div className="weak-row-foot">
                              <span className="hint">{level === 'few' ? `Answer ${ENOUGH - r.total} more to rate this` : `${Math.round(pct * 100)}% right`}</span>
                              <span className="weak-links">
                                {canPractise && (
                                  <button type="button" className="link-button" onClick={() => practise(t)}>
                                    Practise
                                  </button>
                                )}
                                <button type="button" className="link-button" onClick={() => read(t)}>
                                  {t.rules ? 'Rule' : 'Guide'}
                                </button>
                              </span>
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </section>
            );
          })}

          <p className="hint weak-note">
            A &quot;close&quot; answer, as good as the best near enough, counts as right. Your answers are kept in this browser only.{' '}
            <button
              type="button"
              className="link-button"
              onClick={() => {
                if (confirm('Clear your answers by topic? Quiz best scores are kept.')) {
                  resetTopics();
                  setRecords({});
                }
              }}
            >
              Start afresh
            </button>
          </p>
        </>
      )}
    </main>
  );
}
