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
  const step = (d: number) => onChange((s) => ({ ...s, target: Math.min(TARGET_MAX, Math.max(TARGET_MIN, s.target + d)) }));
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
          <p className="hint">{DIFFICULTIES.find((d) => d.id === settings.difficulty)!.blurb}</p>
        </fieldset>

        <fieldset>
          <legend>
            Game to <strong>{settings.target}</strong> points
          </legend>
          <div className="target-row">
            <button type="button" className="btn btn-small" aria-label="Fewer points" onClick={() => step(-1)} disabled={settings.target <= TARGET_MIN}>
              −
            </button>
            <input
              type="range"
              min={TARGET_MIN}
              max={TARGET_MAX}
              step={1}
              value={settings.target}
              onChange={(e) => set('target', Number(e.target.value))}
              aria-label="Points needed to win"
            />
            <button type="button" className="btn btn-small" aria-label="More points" onClick={() => step(1)} disabled={settings.target >= TARGET_MAX}>
              +
            </button>
          </div>
          <div className="target-ends">
            <span>{TARGET_MIN}</span>
            <span>{TARGET_MAX}</span>
          </div>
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
        </fieldset>

        <button type="button" className="btn btn-primary start" onClick={onStart}>
          {canResume ? 'Start a new game' : 'Deal'}
        </button>
      </section>
      {canResume && <p className="hint new-game-note">Dealing starts a new game in place of the one you have saved.</p>}
    </main>
  );
}
