/** @jsxRuntime automatic */
// (The note above: the build config also compiles this file, for propereuchre.com/learn/, and needs telling.)
// Learn: two tracks over the same material. "New to Euchre" starts from the rules; "Sharpen your
// game" goes straight to the decisions where good players differ.
import { useState } from 'react';
import { KindIcon, KindKey, KindLine, type Kind } from './LearnKind.tsx';
import { getRecord, getTrack, isDone, setTrack, type QuizId, type Track } from './progress.ts';

interface Item {
  /** What it is (read, coached hand, quiz...): its icon and label. */
  kind: Kind;
  title: string;
  blurb: string;
  route?: string;
  quiz?: QuizId;
  /** A lesson, shown as done once finished. */
  lesson?: string;
  soon?: boolean;
  /** Starts a new stage of the track, shown as a heading above this item. */
  stage?: string;
}

/** The two tracks; some "New to Euchre" items are also linked from propereuchre.com/learn/. */
export const TRACKS: Record<Track, { label: string; pitch: string; suit: string; red: boolean; intro: string; items: Item[] }> = {
  new: {
    label: 'New to Euchre',
    pitch: 'The rules, a guided first hand, quizzes, and a game with a coach.',
    suit: '♦',
    red: true,
    intro: 'Find out what the game is, read the rules, see them in action, check what you know, then play a real game with the coach beside you.',
    items: [
      { stage: 'Learn the game', kind: 'read', title: 'Why Euchre?', blurb: "Start here: why it's worth learning, and how it differs from Whist.", route: 'why-euchre' },
      { kind: 'read', title: 'The rules', blurb: 'How the game works, in plain language, including our house rules.', route: 'rules' },
      { kind: 'hand', title: 'Your first hand', blurb: 'See the rules in action: one real deal, with a coach explaining each step.', route: 'first-hand', lesson: 'first-hand' },
      { kind: 'hand', title: 'Defending with your partner', blurb: 'The other side calls trumps: when to trump a trick, and when to leave it to your partner.', route: 'defending', lesson: 'defending' },
      { kind: 'read', title: 'Going alone', blurb: 'Dropping your partner: the four times you can, and why it can be worth 4 points.', route: 'going-alone' },
      { kind: 'hand', title: 'Your first loner: as the dealer', blurb: "Going alone in action: you're the dealer, so you pick up a card and throw one away before you play alone.", route: 'first-loner', lesson: 'first-loner' },
      { kind: 'hand', title: 'Your second loner: not the dealer', blurb: 'Name a suit and go alone with the five cards you were dealt, counting trumps as you go.', route: 'second-loner', lesson: 'second-loner' },
      { kind: 'hand', title: 'Defending alone', blurb: 'The other side calls trumps: drop your partner and euchre them by yourself, for 4 points.', route: 'defending-alone', lesson: 'defending-alone' },
      { kind: 'quiz', title: 'Rules quiz', blurb: '10 quick questions a round on the cards, the calling and the scoring.', route: 'quiz/rules', quiz: 'rules' },
      { stage: 'Play with a coach', kind: 'game', title: 'Guided practice game', blurb: "A real game to 5 against Beginner bots, with the coach's hint on every turn.", route: 'practice' },
      { stage: 'Make better calls', kind: 'quiz', title: 'Would you call? (starter)', blurb: 'Real hands with a clear right answer: order it up, name a suit, pass, or go alone?', route: 'quiz/bidding-beginner', quiz: 'bidding-beginner' },
      { stage: 'Play your cards well', kind: 'quiz', title: 'What would you play? (starter)', blurb: 'Card-play puzzles with a clear best card: what to lead, when to trump in, when to let it go.', route: 'quiz/play-beginner', quiz: 'play-beginner' },
      { kind: 'read', title: 'The one-page card', blurb: "The strategy guide's key advice on a single page, to keep handy at the table.", route: 'guide/the-one-page-card' },
    ],
  },
  sharpen: {
    label: 'Sharpen your game',
    pitch: 'Close calls and the evidence behind every rule of thumb.',
    suit: '♠',
    red: false,
    intro: 'The decisions where pub players differ, answered by simulating hundreds of thousands of hands.',
    items: [
      { kind: 'quiz', title: 'Would you call?', blurb: 'Real hands, including the close ones. See how much each choice is worth.', route: 'quiz/bidding', quiz: 'bidding' },
      { kind: 'read', title: 'Strategy guide', blurb: 'Every rule of thumb, with the evidence behind it.', route: 'guide' },
      { kind: 'quiz', title: 'What would you play?', blurb: 'Card-play puzzles from real hands, including the close ones. See what each card is worth.', route: 'quiz/play', quiz: 'play' },
      { kind: 'game', title: 'Play and review', blurb: 'A game against the League bots. After each hand, tap "Review this hand" to see which of your decisions cost points.', route: 'review-game' },
      { kind: 'progress', title: 'Your weak spots', blurb: 'How often you get each kind of decision right in the quizzes and puzzles, weakest first, with a round of just that topic to practise.', route: 'weak-spots' },
    ],
  },
};

export function Learn({ onBack, onGo }: { onBack: () => void; onGo: (route: string) => void }) {
  const [track, pick] = useState<Track | null>(getTrack);
  const choose = (t: Track) => {
    setTrack(t);
    pick(t);
  };

  const ready = track ? TRACKS[track].items.filter((it) => !it.soon) : [];
  const soon = track ? TRACKS[track].items.filter((it) => it.soon) : [];

  return (
    <main className="rules learn">
      <header className="rules-bar">
        <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back to the front page">
          ←
        </button>
        <h1>Learn &amp; improve</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h1>Get better at Euchre</h1>
          <p>{track === null ? 'New to the game, or after an edge at the pub? Pick a track. You can switch at any time.' : 'Pick up where you left off, or switch track below.'}</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <div className={`learn-tracks ${track ? 'learn-tracks-compact' : ''}`} role="tablist" aria-label="Track">
        {(Object.keys(TRACKS) as Track[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={track === t} className={`learn-track ${track === t ? 'learn-track-on' : ''}`} onClick={() => choose(t)}>
            <span className={`learn-track-suit ${TRACKS[t].red ? 'home-suit-red' : 'home-suit-black'}`} aria-hidden="true">{TRACKS[t].suit}</span>
            <span className="learn-track-text">
              <span className="learn-track-label">{TRACKS[t].label}</span>
              <span className="learn-track-pitch">{TRACKS[t].pitch}</span>
              {track === null && (
                <span className="learn-track-has">
                  {TRACKS[t].items.filter((it) => !it.soon).map((it) => it.title.replace(/ \(starter\)$/, '')).join(' · ')}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      {track && (
        <>
          <p className="learn-intro">{TRACKS[track].intro}</p>
          <KindKey kinds={ready.map((it) => it.kind)} />
          <ol className="learn-items">
            {ready.map((it, i) => {
              const rec = it.quiz ? getRecord(it.quiz) : null;
              return (
                <li key={it.title}>
                  {it.stage && <h3 className="learn-stage">{it.stage}</h3>}
                  <button type="button" className="learn-item" onClick={() => onGo(it.route!)}>
                    <KindIcon kind={it.kind} />
                    <span className="learn-item-text">
                      <KindLine kind={it.kind} step={i + 1} />
                      <span className="mode-title">{it.title}</span>
                      <span className="mode-blurb">{it.blurb}</span>
                      {it.lesson && isDone(it.lesson) && <span className="learn-best">Done</span>}
                      {rec && (
                        <span className="learn-best">
                          Best {rec.best}/{rec.total} · {rec.rounds} {rec.rounds === 1 ? 'round' : 'rounds'}
                        </span>
                      )}
                    </span>
                    <span className="learn-go" aria-hidden="true">›</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {soon.length > 0 && (
            <>
              <h3 className="learn-soon-head">Coming soon</h3>
              <ul className="learn-soon">
                {soon.map((it) => (
                  <li key={it.title}>
                    <span className="mode-title">{it.title}</span>
                    <span className="mode-blurb">{it.blurb}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </main>
  );
}
