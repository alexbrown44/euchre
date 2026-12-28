/** @jsxRuntime automatic */
// "Learn Euchre, step by step" as a page of its own, propereuchre.com/learn/, for search engines and
// for sharing. Made at build time (see vite.config.ts) from the app's own text, so they can't drift
// apart: "Why Euchre?" (src/learn/WhyEuchre.tsx), "Your first hand" written out move by move from its
// script (src/learn/firstHand.ts), and the "New to Euchre" track (src/learn/Learn.tsx) as links
// into the app.
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFENDING_TOGETHER } from '../src/learn/defendingTogether.ts';
import { FIRST_HAND } from '../src/learn/firstHand.ts';
import { WhyEuchreContent } from '../src/learn/WhyEuchre.tsx';
import { TRACKS } from '../src/learn/Learn.tsx';
import { KindIcon, KindKey, KindLine } from '../src/learn/LearnKind.tsx';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';
import { Walkthrough } from './walkthrough.tsx';

export const LEARN_URL = 'https://propereuchre.com/learn/';
export const LEARN_TITLE = "Learn Euchre: A Beginner's Guide, Step by Step";
export const LEARN_DESCRIPTION =
  'New to Euchre? Why it’s worth learning, two example hands played trick by trick with a coach’s notes, then quizzes and a practice game.';

/** An app route as a link from this page: pages of their own where there is one, else into the app. */
const href = (route: string) =>
  route === 'rules' ? '/rules/' : route === 'going-alone' ? '/going-alone/' : route === 'guide' ? '/guide/' : `/#${route}`;

/** The sections of each walkthrough: the lesson each starts at. */
const PARTS: [number, string][] = [
  [0, 'The cards'],
  [4, 'The calling'],
  [8, 'The play'],
  [FIRST_HAND.lessons.length - 1, 'The score'],
];
const DEFENDING_PARTS: [number, string][] = [
  [0, 'The deal'],
  [2, 'The call'],
  [3, 'The play'],
  [DEFENDING_TOGETHER.lessons.length - 1, 'What to remember'],
];

const TOC: [string, string][] = [
  ['l-why', 'Why Euchre?'],
  ['l-first-hand', 'A first hand, step by step'],
  ['l-defending', 'Defending, step by step'],
  ['l-practise', 'Practise'],
];

function LearnPage() {
  const items = TRACKS.new.items.filter((it) => !it.soon && it.route && it.route !== 'why-euchre');
  return (
    <main className="rules why guide-page learn-page">
      <header className="rules-bar">
        <a className="btn btn-small rules-back" href="/" aria-label="Proper Euchre: play and learn">
          ←
        </a>
        <h1>Learn Euchre, step by step</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h2>New to Euchre? Start here</h2>
          <p>Why it&apos;s worth learning, two example hands played trick by trick, then somewhere to practise.</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <p className="rules-lead guide-intro">
        Euchre is a quick trick-taking game for four players in two partnerships, with five cards each. This page takes you from
        never having played to your first real hand. For every rule in one place, see <a href="/rules/">our house rules</a>; for when
        to call and go alone, see the <a href="/guide/">strategy guide</a>.
      </p>

      <nav className="rules-toc" aria-label="Contents">
        {TOC.map(([id, name]) => (
          <a key={id} href={`#${id}`}>
            {name}
          </a>
        ))}
      </nav>

      <section id="l-why" className="rules-section">
        <WhyEuchreContent />
      </section>

      <section id="l-first-hand" className="rules-section">
        <h2>A first hand, step by step</h2>
        <p>
          One real deal, played out with a coach&apos;s notes. You sit on the dealer&apos;s left, so you speak and lead first. Your
          partner sits opposite; West and East are your opponents.
        </p>
        <div className="guide-page-actions">
          <a className="btn btn-primary" href="/#first-hand">
            Play this hand yourself
          </a>
        </div>
        <Walkthrough hand={FIRST_HAND} parts={PARTS} />
      </section>

      <section id="l-defending" className="rules-section">
        <h2>Defending with your partner, step by step</h2>
        <p>
          One real deal, played out with a coach&apos;s notes. West, on your left, is the dealer and calls trumps, so your partner
          leads first. You and your partner are the defenders.
        </p>
        <div className="guide-page-actions">
          <a className="btn btn-primary" href="/#defending">
            Play this hand yourself
          </a>
        </div>
        <Walkthrough hand={DEFENDING_TOGETHER} parts={DEFENDING_PARTS} />
      </section>

      <section id="l-practise" className="rules-section">
        <h2>Practise</h2>
        <p>{TRACKS.new.intro}</p>
        <KindKey kinds={items.map((it) => it.kind)} />
        <ol className="learn-items">
          {items.map((it, i) => (
            <li key={it.title}>
              {it.stage && <h3 className="learn-stage">{it.stage}</h3>}
              <a className="learn-item" href={href(it.route!)}>
                <KindIcon kind={it.kind} />
                <span className="learn-item-text">
                  <KindLine kind={it.kind} step={i + 1} />
                  <span className="mode-title">{it.title}</span>
                  <span className="mode-blurb">{it.blurb}</span>
                </span>
                <span className="learn-go" aria-hidden="true">
                  ›
                </span>
              </a>
            </li>
          ))}
        </ol>
        <p className="guide-intro">
          Then, when you&apos;re ready: <a href="/#new-game">play a game against bots</a>.
        </p>
      </section>
    </main>
  );
}

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function learnPage(css: string, today: string): string {
  const main = renderToStaticMarkup(<LearnPage />).replace(/<\/main>$/, `${PAGE_FOOTER}</main>`);
  return pageShell(
    { url: LEARN_URL, title: LEARN_TITLE, description: LEARN_DESCRIPTION, shareTitle: 'Learn Euchre, step by step', published: '2026-12-20' },
    main,
    css,
    today,
  );
}
