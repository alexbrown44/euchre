// Play against bots: choose the bots' strength, the game's length and the speed, then deal.
import { TARGET_MAX, TARGET_MIN } from '../config.ts';
import { DIFFICULTIES } from '../game/bots.ts';
import type { Settings, Speed } from '../settings.ts';

const SPEEDS: { id: Speed; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
];

interface Props {
  settings: Settings;
  onChange: (update: (s: Settings) => Settings) => void;
  onStart: () => void;
  canResume: boolean;
  onBack: () => void;
}

export function NewGame({ settings, onChange, onStart, canResume, onBack }: Props) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange((s) => ({ ...s, [k]: v }));
  return (
    <main className="rules new-game">
      <header className="rules-bar">
        <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h1>Play against bots</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h2>Take a seat at the table</h2>
          <p>You and a bot partner, sitting opposite, against two bots. Your choices are remembered for next time.</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>
      <section className="panel setup" aria-label="Game settings">
        <fieldset>
          <legend>Bot strength</legend>
          <div className="seg">
            {DIFFICULTIES.map((d) => (
              <button key={d.id} type="button" className={settings.difficulty === d.id ? 'on' : ''} aria-pressed={settings.difficulty === d.id} onClick={() => set('difficulty', d.id)}>
                {d.label}
              </button>
            ))}
          </div>
          <details className="levels-compare">
            <summary>How do the levels differ?</summary>
            <ul>
              {DIFFICULTIES.map((d) => (
                <li key={d.id}>
                  <strong>{d.label}:</strong> {d.blurb}
                </li>
              ))}
            </ul>
            <p>We had the bots play each other thousands of times, in games to 10:</p>
            <ul>
              <li><strong>Regular</strong> beat <strong>Beginner</strong> in 72 games out of 100.</li>
              <li><strong>League</strong> beat <strong>Regular</strong> in 62 games out of 100.</li>
              <li><strong>League</strong> beat <strong>Beginner</strong> in 80 games out of 100.</li>
            </ul>
            <p className="levels-compare-note">
              Even League bots lose some games to Beginners: in Euchre, the cards you&apos;re dealt decide a lot. Your partner is a bot of the same level, so
              a stronger level gives you a stronger partner as well as stronger opponents.
            </p>
          </details>
        </fieldset>

        <fieldset>
          <legend>
            Game to <strong>{settings.target}</strong> points
          </legend>
          <input
            className="target-slider"
            type="range"
            min={TARGET_MIN}
            max={TARGET_MAX}
            step={1}
            value={settings.target}
            aria-label="Points to win"
            onChange={(e) => set('target', Number(e.target.value))}
          />
          <div className="target-ends" aria-hidden="true">
            <span>{TARGET_MIN}: a short practice game</span>
            <span>{TARGET_MAX}</span>
          </div>
          <p className="hint">League games are usually to 10, 15, 20 or 21.</p>
        </fieldset>

        <fieldset>
          <legend>Bot speed</legend>
          <div className="seg">
            {SPEEDS.map((sp) => (
              <button key={sp.id} type="button" className={settings.speed === sp.id ? 'on' : ''} aria-pressed={settings.speed === sp.id} onClick={() => set('speed', sp.id)}>
                {sp.label}
              </button>
            ))}
          </div>
          <p className="hint">Euchre is a fast game, but Normal speed gives the best experience on screen.</p>
        </fieldset>

        {canResume && <p className="new-game-note">You have a game saved. Starting a new one replaces it.</p>}
        <button type="button" className="btn btn-primary start" onClick={onStart}>
          {canResume ? 'Start a new game' : 'Deal'}
        </button>
      </section>
    </main>
  );
}
