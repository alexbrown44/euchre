// "Your record": your finished games against the bots, your calls checked against the League bot's
// on the same cards, and your rates beside League bots'. Kept in this browser only.
import { useMemo, useState } from 'react';
import { parseCard, SUIT_NAME } from '../../../engine/src/cards.ts';
import { DIFFICULTIES, type Difficulty } from '../game/bots.ts';
import { clearRecord, diffTopic, KINDS, loadGames, roleText, summarize, whereText, type Diff, type DiffKind, type GameLine, type Rate } from '../record/record.ts';
import { LEAGUE } from '../record/benchmarks.ts';
import { topicInfo } from '../learn/topics.ts';
import { guideAnchor } from '../learn/guideDoc.ts';
import { CardView } from './CardView.tsx';

type Filter = 'all' | Difficulty;
/** The bots filter, kept while you look at a list of hands and come back. */
let lastFilter: Filter = 'all';

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** The guide's rule for calling, without the going-alone part that follows it. */
const firstSentence = (t: string) => t.split(/(?<=\.) /)[0]!;

function Bar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="rules-bar">
      <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
        ←
      </button>
      <h1>{title}</h1>
    </header>
  );
}

function Hero() {
  return (
    <section className="learn-hero">
      <div>
        <h2>How your game is going</h2>
        <p>Your games against the bots, and your calls checked against the League bot&apos;s on the same cards.</p>
      </div>
      <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
    </section>
  );
}

function Filters({ filter, setFilter, games }: { filter: Filter; setFilter: (f: Filter) => void; games: GameLine[] }) {
  const levels = DIFFICULTIES.filter((d) => games.some((g) => g.level === d.id));
  if (levels.length < 2) return null;
  return (
    <div className="rec-filters" role="group" aria-label="Which bots">
      {[{ id: 'all' as Filter, label: 'All bots' }, ...levels.map((d) => ({ id: d.id as Filter, label: d.label }))].map((f) => (
        <button key={f.id} type="button" className={`rec-chip ${filter === f.id ? 'rec-chip-on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
          {f.label}
        </button>
      ))}
    </div>
  );
}

function readGuide(topic: string, onGo: (route: string) => void) {
  const t = topicInfo(topic);
  const a = t?.guide ? guideAnchor(t.guide) : null;
  if (a) onGo(`guide/${a}`);
}

function RateRow({ label, r, bots, count }: { label: string; r: Rate; bots: number; count?: string }) {
  const apart = r.enough && Math.abs(r.you - bots) >= 0.05;
  return (
    <tr>
      <th scope="row">{label}</th>
      <td className={apart ? 'rec-apart' : ''}>{r.of === 0 ? '–' : count ?? pct(r.you)}</td>
      <td>{pct(bots)}</td>
    </tr>
  );
}

export function Record({ kind, onBack, onGo }: { kind: string | null; onBack: () => void; onGo: (route: string) => void }) {
  const [all, setAll] = useState(loadGames);
  const [filter, setFilterState] = useState<Filter>(lastFilter);
  const setFilter = (f: Filter) => {
    lastFilter = f;
    setFilterState(f);
  };
  const games = useMemo(() => (filter === 'all' ? all : all.filter((g) => g.level === filter)), [all, filter]);
  const sum = useMemo(() => summarize(games), [games]);

  const info = KINDS.find((k) => k.kind === kind);
  if (info) return <Hands kind={info.kind} games={games} all={all} onBack={onBack} onGo={onGo} />;

  if (all.length === 0) {
    return (
      <main className="rules rec">
        <Bar title="Your record" onBack={onBack} />
        <Hero />
        <p className="rules-lead">
          Finish a game against the bots and it appears here: games won, and every call you make checked against what the League bot
          would have done with the same cards.
        </p>
        <button type="button" className="btn btn-primary rec-start" onClick={() => onGo('new-game')}>
          Play a game
        </button>
        <p className="hint">Guided practice games aren&apos;t counted. Your record is kept in this browser only.</p>
        <HomeScreenNote />
      </main>
    );
  }

  const r = sum.rates;
  const few = [
    !r.callTrump.enough && r.callTrump.of > 0 && `${r.callTrump.of} ${r.callTrump.of === 1 ? 'hand' : 'hands'}`,
    !r.lonersMarched.enough && r.lonersMarched.of > 0 && `${r.lonersMarched.of} ${r.lonersMarched.of === 1 ? 'loner' : 'loners'}`,
  ].filter(Boolean);

  return (
    <main className="rules rec">
      <Bar title="Your record" onBack={onBack} />
      <Hero />
      <Filters filter={filter} setFilter={setFilter} games={all} />

      <div className="rec-tiles">
        <div className="rec-tile">
          <b>{sum.games}</b>
          <span>{sum.games === 1 ? 'game' : 'games'}</span>
        </div>
        <div className="rec-tile">
          <b>{sum.games ? pct(sum.won / sum.games) : '–'}</b>
          <span>won ({sum.won})</span>
        </div>
        <div className="rec-tile">
          <b>{sum.streak}</b>
          <span>win streak, best {sum.bestStreak}</span>
        </div>
      </div>

      <button type="button" className="btn btn-primary rec-play" onClick={() => onGo('new-game')}>
        Play a game
      </button>

      <section className="rec-section">
        <h2>Your calls, checked</h2>
        {sum.checked === 0 ? (
          <p className="hint">No calls to check yet.</p>
        ) : (
          <p>
            {sum.checked} calls and passes checked against the League bot on the same cards. You agreed on{' '}
            <strong>
              {sum.agreed} ({pct(sum.agreed / sum.checked)})
            </strong>
            .
          </p>
        )}
        {sum.kinds.map((k) => (
          <div key={k.kind} className="rec-diff">
            <button type="button" className="rec-diff-main" onClick={() => onGo(`record/${k.kind}`)}>
              <span className="rec-diff-head">
                <span>{k.label}</span>
                <span className="rec-count">{k.count}</span>
              </span>
              {(k.kind === 'weakCall' || k.mostly) && (
                <span className="hint">
                  {[k.kind === 'weakCall' && `Euchred on ${k.euchred} of them`, k.mostly && `Mostly ${whereText(k.mostly.topic)} (${k.mostly.count})`]
                    .filter(Boolean)
                    .join('. ')}
                </span>
              )}
            </button>
            <span className="rec-links">
              <button type="button" className="link-button" onClick={() => onGo(`record/${k.kind}`)}>
                See the hands
              </button>
              {k.mostly && (
                <>
                  <button type="button" className="link-button" onClick={() => readGuide(k.mostly!.topic, onGo)}>
                    Guide
                  </button>
                  <button type="button" className="link-button" onClick={() => onGo(`quiz/topic/${k.mostly!.topic}`)}>
                    Practise
                  </button>
                </>
              )}
            </span>
          </div>
        ))}
        {sum.checked > 0 && sum.kinds.length === 0 && <p className="hint">Every call matched the League bot&apos;s.</p>}
      </section>

      <section className="rec-section">
        <h2>You and League bots</h2>
        <table className="rec-rates">
          <thead>
            <tr>
              <td />
              <th scope="col">You</th>
              <th scope="col">League bots</th>
            </tr>
          </thead>
          <tbody>
            <RateRow label="Call trumps" r={r.callTrump} bots={LEAGUE.callTrump} />
            <RateRow label="Euchred when you call" r={r.euchredCalling} bots={LEAGUE.euchredCalling} />
            <RateRow label="Euchre the other side's calls" r={r.euchreMakers} bots={LEAGUE.euchreMakers} />
            <RateRow
              label="Loners marched (Up and Down too)"
              r={r.lonersMarched}
              bots={LEAGUE.lonersMarched}
              count={`${Math.round(r.lonersMarched.you * r.lonersMarched.of)} of ${r.lonersMarched.of}`}
            />
          </tbody>
        </table>
        {few.length > 0 && <p className="hint">Only {few.join(' and ')} so far: too few to compare closely yet.</p>}
        <p className="hint">
          League bots playing each other, over {LEAGUE.games.toLocaleString('en-GB')} games. Your rates also depend on the bots you play: weaker
          opponents call less well, so you euchre them more.
        </p>
      </section>

      <p className="hint rec-note">
        Guided practice games aren&apos;t counted. Your record is kept in this browser only.{' '}
        <button
          type="button"
          className="link-button"
          onClick={() => {
            if (confirm('Clear your record? Every game and checked call will be deleted.')) {
              clearRecord();
              setAll([]);
            }
          }}
        >
          Clear my record
        </button>
      </p>
      <HomeScreenNote />
    </main>
  );
}

/** Deleting a Home Screen icon deletes everything the app saved with it (Alex lost a record this way, 27 Dec 2026). */
function HomeScreenNote() {
  return (
    <p className="hint">
      If you added Proper Euchre to your phone&apos;s Home Screen, deleting its icon also deletes your record. The app always opens the
      latest version, so there&apos;s no need to delete it and add it again.
    </p>
  );
}

function Hands({ kind, games, all, onBack, onGo }: { kind: DiffKind; games: GameLine[]; all: GameLine[]; onBack: () => void; onGo: (route: string) => void }) {
  const info = KINDS.find((k) => k.kind === kind)!;
  const items: { d: Diff; g: GameLine; n: number }[] = [];
  for (const g of games) for (const d of g.diffs) if (d.kind === kind) items.push({ d, g, n: all.indexOf(g) + 1 });
  items.reverse();
  const topics = new Map<string, number>();
  for (const { d } of items) topics.set(diffTopic(d), (topics.get(diffTopic(d)) ?? 0) + 1);
  const top = [...topics.entries()].sort((a, b) => b[1] - a[1])[0];

  return (
    <main className="rules rec">
      <Bar title={info.label} onBack={onBack} />
      <p className="rules-lead">
        {items.length} {items.length === 1 ? 'hand' : 'hands'} where {info.blurb}.
        {top && items.length >= 3 && top[1] * 2 >= items.length && ` ${top[1]} were ${whereText(top[0])}.`}
      </p>
      {items.map(({ d, g, n }) => {
        const up = parseCard(d.upcard);
        return (
          <article key={`${g.id}-${d.hand}-${d.phase}`} className="rec-hand">
            <p className="hint">
              Game {n}, hand {d.hand} · {roleText(d)} · {d.phase === 'afterCall' ? 'after the call' : d.phase === 'round1' ? 'round one' : 'round two'} ·{' '}
              you {d.score[0]}, them {d.score[1]}, to {g.target}
            </p>
            <div className="rec-hand-up">
              {d.phase === 'afterCall' && d.trump ? (
                <span>Trumps: {SUIT_NAME[d.trump]}</span>
              ) : (
                <>
                  <span>{d.phase === 'round1' ? 'Turned up:' : 'Turned down:'}</span>
                  <CardView card={up} size="table" dimmed={d.phase === 'round2'} />
                </>
              )}
            </div>
            <div className="rec-hand-cards" aria-label="Your hand">
              {d.cards.map((c) => (
                <CardView key={c} card={parseCard(c)} size="hand" />
              ))}
            </div>
            <p className="rec-calls">
              <span>
                <strong>You:</strong> {d.you}
              </span>
              <span>
                <strong>League bot:</strong> {d.bot}
              </span>
            </p>
            {d.result !== null && kind === 'weakCall' && <p className="hint">{d.result < 0 ? `Euchred: ${-d.result} to the other side.` : `Made: ${d.result} to you.`}</p>}
            {d.why && <p className="rec-why">{(kind === 'passedCall' || kind === 'weakCall') && !/alone/.test(d.you + d.bot) ? firstSentence(d.why) : d.why}</p>}
          </article>
        );
      })}
      {top && (
        <p>
          <button type="button" className="link-button" onClick={() => readGuide(top[0], onGo)}>
            Read the guide: {topicInfo(top[0])?.name.toLowerCase()}
          </button>
        </p>
      )}
    </main>
  );
}
