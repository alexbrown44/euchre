/** @jsxRuntime automatic */
// "Learn Euchre: a beginner's guide" as a page of its own, propereuchre.com/learn/, for search engines
// and for sharing. Made at build time (see vite.config.ts). The game comes first: a two-minute summary,
// two coached hands written out move by move from their scripts (src/learn/firstHand.ts and
// defendingTogether.ts), the mistakes beginners make (from STRATEGY_GUIDE.md), what to do next, and
// last "Why Euchre?" (src/learn/WhyEuchre.tsx). Full rules belong to /rules/, so this page only sums up.
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFENDING_TOGETHER } from '../src/learn/defendingTogether.ts';
import { FIRST_HAND } from '../src/learn/firstHand.ts';
import { Ladder } from '../src/learn/FirstHandPicture.tsx';
import { WhyEuchreContent } from '../src/learn/WhyEuchre.tsx';
import { TRACKS } from '../src/learn/Learn.tsx';
import { SuitText } from '../src/learn/SuitText.tsx';
import { KindIcon, KindKey, KindLine } from '../src/learn/LearnKind.tsx';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';
import { Walkthrough } from './walkthrough.tsx';

export const LEARN_URL = 'https://propereuchre.com/learn/';
export const LEARN_TITLE = "Learn Euchre: A Beginner's Guide, Step by Step";
export const LEARN_DESCRIPTION =
  'New to Euchre? The game in two minutes, two real hands played trick by trick with a coach’s notes, the mistakes beginners make, and what to try next.';

/** An app route as a link from this page: pages of their own where there is one, else into the app. */
const href = (route: string) =>
  route === 'rules' ? '/rules/' : route === 'going-alone' ? '/going-alone/' : route === 'guide' ? '/guide/' : route.startsWith('guide/') ? `/guide/#${route.slice(6)}` : `/#${route}`;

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
  ['l-basics', 'Euchre in two minutes'],
  ['l-first-hand', 'Your first hand'],
  ['l-defending', 'Defending'],
  ['l-mistakes', 'Beginners’ mistakes'],
  ['l-next', 'What to do next'],
  ['l-why', 'Why Euchre?'],
];

/** What to do next, by route: only what this page doesn't already contain. The wording is the app's
 *  own (the "New to Euchre" track), except where this page needs to say more. */
const NEXT: [string, string?][] = [
  ['quiz/rules'],
  ['practice'],
  ['going-alone', 'Playing without your partner: when you can, when you should, and three real hands played trick by trick.'],
  ['quiz/bidding-beginner'],
  ['quiz/play-beginner'],
  ['guide/the-one-page-card'],
];

function LearnPage() {
  const next = NEXT.map(([route, blurb]) => {
    const it = TRACKS.new.items.find((x) => x.route === route);
    if (!it) throw new Error(`/learn/ links to ${route}, which isn't in the New to Euchre track`);
    return { ...it, blurb: blurb ?? it.blurb, href: href(route) };
  });
  return (
    <main className="rules why guide-page learn-page">
      <header className="rules-bar">
        <a className="btn btn-small rules-back" href="/" aria-label="Proper Euchre: play and learn">
          ←
        </a>
        <h1>Learn Euchre: a beginner&apos;s guide</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h2>New to Euchre? Start here</h2>
          <p>
            Euchre is a quick card game for four players in two teams. This page explains how it works, then plays out two real hands,
            trick by trick, with a coach&apos;s notes.
          </p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <div className="guide-page-actions">
        <a className="btn btn-primary" href="/#first-hand">
          Play your first hand
        </a>
      </div>

      <nav className="rules-toc" aria-label="Contents">
        {TOC.map(([id, name]) => (
          <a key={id} href={`#${id}`}>
            {name}
          </a>
        ))}
      </nav>

      <section id="l-basics" className="rules-section">
        <h2>Euchre in two minutes</h2>
        <ul className="why-list">
          <li>
            <strong>The teams.</strong> Your partner sits opposite you, and you win or lose together.
          </li>
          <li>
            <strong>The cards.</strong> There are 25: the 9 to the Ace of each suit, plus the Joker, which we call the Benny. Everyone gets 5
            cards. The other 5 are the kitty, and its top card is turned face up.
          </li>
          <li>
            <strong>The tricks.</strong> Each player plays one card, and the best card wins the trick. If you can follow the suit that was
            led, you must. If you can&apos;t, you may play anything. There are 5 tricks in a hand.
          </li>
          <li>
            <strong>Trumps.</strong> One suit is trumps, and any trump beats every card of the other suits. The Benny is always the highest
            trump. Next come two Jacks, called Bowers: the Jack of trumps (the Right Bower), then the other Jack of the same colour (the Left
            Bower). With hearts as trumps, they rank like this:
          </li>
        </ul>
        <Ladder trump="hearts" />
        <ul className="why-list">
          <li>
            <strong>The calling.</strong> The players choose trumps. Starting on the dealer&apos;s left, each player can make the turned-up
            card&apos;s suit trumps, or pass. If someone does, the dealer usually picks that card up and throws one away. If everyone passes, you go round once more, and this time you can name any other suit.
          </li>
          <li>
            <strong>The scoring.</strong> The team that called needs at least 3 of the 5 tricks. Three or 4 tricks score 1 point, and all 5
            score 2. Take fewer than 3 and you&apos;ve been euchred: the other team scores 2.
          </li>
          <li>
            <strong>Going alone.</strong> With a very strong hand, you can play without your partner. Win all 5 tricks that way and it&apos;s
            worth 4 points.
          </li>
        </ul>
        <p className="guide-intro">
          That&apos;s enough to follow the hands below. For the finer points, see <a href="/rules/">the full rules</a>.
        </p>
        <p className="guide-intro">
          <strong>Used to the 24-card game?</strong> Most of it is the same. We play the Cornish pub way, which adds the Benny. If the
          dealer&apos;s partner orders the card up, one of the two must play alone. Defenders can go alone too. And if everyone passes twice,
          the hand is thrown in: the dealer doesn&apos;t have to call.
        </p>
      </section>

      <section id="l-first-hand" className="rules-section">
        <h2>Your first hand, step by step</h2>
        <p>
          One real deal, played out with a coach&apos;s notes. You sit on the dealer&apos;s left, so you speak and lead first. Read it here, or
          play the same hand yourself.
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
          This time the other team calls trumps, and you try to stop them. West, on your left, is the dealer, so your partner leads first.
        </p>
        <div className="guide-page-actions">
          <a className="btn btn-primary" href="/#defending">
            Play this hand yourself
          </a>
        </div>
        <Walkthrough hand={DEFENDING_TOGETHER} parts={DEFENDING_PARTS} />
      </section>

      <section id="l-mistakes" className="rules-section">
        <h2>Five mistakes beginners make</h2>
        <ol className="why-list">
          <li>
            <strong>Forgetting that the Left Bower is a trump.</strong> With hearts as trumps, the <SuitText text="J♦" /> is a heart, not a
            diamond. If hearts are led and it&apos;s your only trump, you must play it. If diamonds are led, it doesn&apos;t count as following
            suit.
          </li>
          <li>
            <strong>Trumping your partner&apos;s Ace.</strong> If your partner&apos;s Ace of another suit is winning the trick, leave it alone
            and keep your trump for later. The exception is when trumps are all you have left.
          </li>
          <li>
            <strong>Ordering up when an opponent is the dealer.</strong> The dealer picks up the card, so you&apos;re giving the other team an
            extra trump. Even with 3 trumps, it&apos;s usually better to pass.
          </li>
          <li>
            <strong>Being too afraid of getting euchred.</strong> If you pass a good hand, the other team often calls instead. We ran 20,000
            computer games between two teams: one called by our guide, and the other waited for stronger hands. The cautious team was euchred
            less often when it called, but won only 46% of the games.
          </li>
          <li>
            <strong>Throwing away an Ace.</strong> When you can&apos;t follow suit and don&apos;t want to trump, throw your lowest card that
            isn&apos;t a trump. An Ace of another suit may well win you a later trick.
          </li>
        </ol>
        <p className="guide-intro">
          The <a href="/guide/">strategy guide</a> has more on the last four, with the evidence.
        </p>
      </section>

      <section id="l-next" className="rules-section">
        <h2>What to do next</h2>
        <p>Check what you&apos;ve learned, then play a real game with a coach beside you. The rest will help you play it better.</p>
        <KindKey kinds={next.map((it) => it.kind)} />
        <ol className="learn-items">
          {next.map((it, i) => (
            <li key={it.title}>
              <a className="learn-item" href={it.href}>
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

      <section id="l-why" className="rules-section">
        <WhyEuchreContent />
      </section>
    </main>
  );
}

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function learnPage(css: string, today: string): string {
  const main = renderToStaticMarkup(<LearnPage />).replace(/<\/main>$/, `${PAGE_FOOTER}</main>`);
  return pageShell(
    { url: LEARN_URL, title: LEARN_TITLE, description: LEARN_DESCRIPTION, shareTitle: "Learn Euchre: a beginner's guide", published: '2026-12-20' },
    main,
    css,
    today,
  );
}
