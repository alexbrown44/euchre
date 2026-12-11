import { APP_NAME, APP_TAGLINE } from '../config.ts';

interface Props {
  onPlay: () => void;
  onRules: () => void;
  onLearn: () => void;
  onAbout: () => void;
  onRecord: () => void;
  canResume: boolean;
  onResume: () => void;
}

export function Home({ onPlay, onRules, onLearn, onAbout, onRecord, canResume, onResume }: Props) {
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
      </header>

      {canResume && (
        <button type="button" className="btn btn-primary resume" onClick={onResume}>
          Resume your game
        </button>
      )}

      <section className="modes" aria-label="Choose how to play">
        <button type="button" className="mode" onClick={onPlay}>
          <span className="learn-track-suit home-suit-black" aria-hidden="true">♠</span>
          <span className="mode-text">
            <span className="mode-title">Play against bots</span>
            <span className="mode-blurb">You and a bot partner against two bots.</span>
          </span>
          <span className="learn-go" aria-hidden="true">›</span>
        </button>
        <button type="button" className="mode" onClick={onLearn}>
          <span className="learn-track-suit home-suit-red" aria-hidden="true">♦</span>
          <span className="mode-text">
            <span className="mode-title">Learn &amp; improve</span>
            <span className="mode-blurb">Rules, quizzes and puzzles, from beginner to league player.</span>
          </span>
          <span className="learn-go" aria-hidden="true">›</span>
        </button>
      </section>

      <button type="button" className="home-rules" onClick={onRules}>
        <span>How to play: our rules</span>
        <span className="learn-go" aria-hidden="true">›</span>
      </button>
      <button type="button" className="home-rules" onClick={onRecord}>
        <span>Your record: games and calls</span>
        <span className="learn-go" aria-hidden="true">›</span>
      </button>

      <footer className="home-foot">
        <button type="button" className="home-foot-link" onClick={onAbout}>
          About &amp; feedback
        </button>
        <p className="home-foot-line">Built for our Cornish pub league</p>
      </footer>
    </main>
  );
}
