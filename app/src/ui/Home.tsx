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

      <nav className="home-links" aria-label="More">
        <button type="button" className="home-link" onClick={onRules}>
          <span className="home-link-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
              <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
              <path d="M9 8h7M9 12h5" />
            </svg>
          </span>
          <span className="home-link-title">Our rules</span>
          <span className="home-link-blurb">How to play, the Cornish way</span>
        </button>
        <button type="button" className="home-link" onClick={onRecord}>
          <span className="home-link-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20h16" />
              <path d="M7 16v-5M12 16V6M17 16v-8" />
            </svg>
          </span>
          <span className="home-link-title">Your record</span>
          <span className="home-link-blurb">Games won, and your calls checked</span>
        </button>
      </nav>

      <footer className="home-foot">
        <button type="button" className="home-foot-link" onClick={onAbout}>
          About &amp; feedback
        </button>
        <nav className="home-foot-pages" aria-label="Pages to read and share">
          <a className="home-foot-link" href="/learn/">Learn Euchre</a>
          <a className="home-foot-link" href="/rules/">Rules</a>
          <a className="home-foot-link" href="/going-alone/">Going alone</a>
          <a className="home-foot-link" href="/guide/">Strategy guide</a>
          <a className="home-foot-link" href="/history/">History</a>
        </nav>
        <p className="home-foot-line">Built for our Cornish pub league</p>
      </footer>
    </main>
  );
}
