/** @jsxRuntime automatic */
// "Learn Euchre, step by step" as a page of its own, propereuchre.com/learn/, for search engines and
// for sharing. Made at build time (see vite.config.ts) from the app's own text, so they can't drift
// apart: "Why Euchre?" (src/learn/WhyEuchre.tsx), "Your first hand" written out move by move from its
// script (src/learn/firstHand.ts), and the "New to Euchre" track (src/learn/Learn.tsx) as links
// into the app.
import { renderToStaticMarkup } from 'react-dom/server';
import { cardLabel, parseCard, SUIT_NAME } from '../../engine/src/cards.ts';
import type { Trick } from '../../engine/src/play.ts';
import { FIRST_DEAL, LESSONS, tableAt, type Lesson, type Move } from '../src/learn/firstHand.ts';
import { Picture } from '../src/learn/FirstHandPicture.tsx';
import { SuitText } from '../src/learn/SuitText.tsx';
import { WhyEuchreContent } from '../src/learn/WhyEuchre.tsx';
import { TRACKS } from '../src/learn/Learn.tsx';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';

export const LEARN_URL = 'https://propereuchre.com/learn/';
export const LEARN_TITLE = "Learn Euchre: A Beginner's Guide, Step by Step";
export const LEARN_DESCRIPTION =
  'New to Euchre? Why it’s worth learning, a real hand played trick by trick with a coach’s notes, then quizzes and a practice game.';

const NAMES = ['You', 'West', 'Partner', 'East'] as const;
const label = (id: string) => {
  const c = cardLabel(parseCard(id));
  return c === 'Benny' ? 'the Benny' : c;
};
/** An app route as a link from this page: pages of their own where there is one, else into the app. */
const href = (route: string) =>
  route === 'rules' ? '/rules/' : route === 'going-alone' ? '/going-alone/' : route === 'guide' ? '/guide/' : `/#${route}`;

/** The sections of the walkthrough: the lesson each starts at. */
const PARTS: [number, string][] = [
  [0, 'The cards'],
  [4, 'The calling'],
  [8, 'The play'],
  [LESSONS.length - 1, 'The score'],
];

function list(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** What the other players did before the coach speaks, in words. */
function movesText(moves: Move[]): string | null {
  if (moves.length === 0) return null;
  if (moves.every((m) => 'bid' in m && m.bid.type === 'pass')) return `${list(moves.map((m) => NAMES[m.seat]))} ${moves.length === 1 ? 'passes' : 'pass'}.`;
  return moves.map((m) => ('card' in m ? `${NAMES[m.seat]} plays ${label(m.card)}` : `${NAMES[m.seat]} passes`)).join('. ') + '.';
}

function yourText(l: Lesson): string | null {
  if (!l.you) return null;
  if ('card' in l.you) return `You play ${label(l.you.card)}.`;
  const b = l.you.bid;
  return b.type === 'pass' ? 'You pass.' : b.type === 'name' ? `You name ${SUIT_NAME[b.suit].toLowerCase()} as trumps.` : null;
}

function trickText(t: Trick, n: number): string {
  const plays = t.plays.map((p) => `${NAMES[p.seat]} ${cardLabel(p.card)}`).join(' · ');
  return `Trick ${n}: ${plays}. ${t.winner === 0 ? 'You win' : `${NAMES[t.winner!]} wins`}.`;
}

function Walkthrough() {
  return (
    <>
      {LESSONS.map((l, i) => {
        const part = PARTS.find(([at]) => at === i);
        const before = movesText(l.before ?? []);
        const mine = yourText(l);
        const done = l.review ? tableAt(i, (l.before ?? []).length).play : null;
        const trick = done && done.tricks.length > 0 ? done.tricks[done.tricks.length - 1]! : null;
        return (
          <div key={i} className="fh-step">
            {part && <h3>{part[1]}</h3>}
            {i === 2 && (
              <p className="fh-hand">
                <strong>Your cards:</strong> <SuitText text={FIRST_DEAL.hands[0]!.map(cardLabel).join(' ')} />
              </p>
            )}
            {before && !trick && (
              <p className="fh-moves">
                <SuitText text={before} />
              </p>
            )}
            {trick && (
              <p className="fh-trick">
                <SuitText text={trickText(trick, done!.tricks.length)} />
              </p>
            )}
            {l.say
              .replace(' Your trumps are now sorted to the left of your hand.', '')
              .split('\n\n')
              .map((para, k) => (
                <p key={k}>
                  <SuitText text={para} />
                </p>
              ))}
            {l.show && <Picture show={l.show} />}
            {mine && (
              <p className="fh-you">
                <SuitText text={mine} />
              </p>
            )}
          </div>
        );
      })}
      <div className="rules-table-wrap">
        <table className="rules-table why-table">
          <caption>All four hands, and the kitty</caption>
          <tbody>
            {FIRST_DEAL.hands.map((h, s) => (
              <tr key={s}>
                <th scope="row">{NAMES[s]}</th>
                <td>
                  <SuitText text={h.map(cardLabel).join(' ')} />
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row">Kitty</th>
              <td>
                <SuitText text={FIRST_DEAL.kitty.map(cardLabel).join(' ')} /> (the {cardLabel(FIRST_DEAL.upcard)} turned up)
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

const TOC: [string, string][] = [
  ['l-why', 'Why Euchre?'],
  ['l-first-hand', 'A first hand, step by step'],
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
          <p>Why it&apos;s worth learning, a real hand played trick by trick, then somewhere to practise.</p>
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
        <Walkthrough />
      </section>

      <section id="l-practise" className="rules-section">
        <h2>Practise</h2>
        <p>{TRACKS.new.intro}</p>
        <ol className="learn-items">
          {items.map((it, i) => (
            <li key={it.title}>
              {it.stage && <h3 className="learn-stage">{it.stage}</h3>}
              <a className="learn-item" href={href(it.route!)}>
                <span className="learn-step" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="learn-item-text">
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
