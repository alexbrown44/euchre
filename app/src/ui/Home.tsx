import { APP_NAME, APP_TAGLINE } from '../config.ts';

interface Props {
  onPlay: () => void;
  onRules: () => void;
  onLearn: () => void;
  onAbout: () => void;
  canResume: boolean;
  onResume: () => void;
}

export function Home({ onPlay, onRules, onLearn, onAbout, canResume, onResume }: Props) {
  return (
    <main className="home">
      <header className="home-head">
        <div className="home-suits" aria-hidden="true">
          <span className="home-suit home-suit-black">♠</span>
          <span className="home-suit home-suit-red">♥</span>
          <span className="home-suit home-suit-red">♦</span>
          <span className="home-suit home-suit-black">♣</span>
        </div>
        <div className="home-brand">
          <img className="home-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
          <div className="home-title">
            <h1>{APP_NAME}</h1>
            <p className="tagline">{APP_TAGLINE}</p>
          </div>
        </div>
        <button type="button" className="rules-link" onClick={onRules}>
          How to play: our rules →
        </button>
      </header>

      {canResume && (
        <button type="button" className="btn btn-primary resume" onClick={onResume}>
          Resume your game
        </button>
      )}

      <section className="modes" aria-label="Choose how to play">
        <button type="button" className="mode" onClick={onPlay}>
          <span className="mode-text">
            <span className="mode-title">Play against bots</span>
            <span className="mode-blurb">You and a bot partner against two bots. Choose how strong they are and how long the game is.</span>
          </span>
          <span className="learn-go" aria-hidden="true">›</span>
        </button>
        <button type="button" className="mode" onClick={onLearn}>
          <span className="mode-text">
            <span className="mode-title">Learn &amp; improve</span>
            <span className="mode-blurb">New to Euchre or a seasoned player: the rules, quizzes, puzzles, and the evidence behind every call.</span>
          </span>
          <span className="learn-go" aria-hidden="true">›</span>
        </button>
      </section>

      <footer className="home-foot">
        <button type="button" className="home-foot-link" onClick={onAbout}>
          About &amp; feedback
        </button>
      </footer>
    </main>
  );
}
