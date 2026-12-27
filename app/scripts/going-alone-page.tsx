/** @jsxRuntime automatic */
// Going alone as a page of its own, propereuchre.com/going-alone/: the topic people search for most
// (Search Console, Dec 2026). It's the app's own Going alone page (src/learn/GoingAlone.tsx)
// rendered to plain HTML at build time (see vite.config.ts), with the three coached hands written out
// from their scripts (src/learn/firstLoner.ts, secondLoner.ts, defendingAlone.ts), so the two can't drift apart.
import { renderToStaticMarkup } from 'react-dom/server';
import { GoingAlone } from '../src/learn/GoingAlone.tsx';
import { FIRST_LONER } from '../src/learn/firstLoner.ts';
import { DEFENDING_ALONE } from '../src/learn/defendingAlone.ts';
import { SECOND_LONER } from '../src/learn/secondLoner.ts';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';
import { Walkthrough } from './walkthrough.tsx';

export const ALONE_URL = 'https://propereuchre.com/going-alone/';
export const ALONE_TITLE = 'Going Alone in Euchre: When to Drop Your Partner';
export const ALONE_DESCRIPTION =
  'When to go alone in Euchre, with three example hands played trick by trick: as the dealer, as a non-dealer and defending alone. Plus what a loner scores.';

/** The three coached hands on going alone, written out. `parts`: each section, with the lesson it starts at. */
function LonerHands() {
  const hands = [
    {
      hand: FIRST_LONER,
      id: 'a-loner-hand',
      heading: 'A loner hand as the dealer, step by step',
      seats: "You're the dealer. Your partner sits opposite; West, on your left, and East are your opponents.",
      parts: [[0, 'The deal'], [3, 'The call'], [5, 'The play']] as [number, string][],
    },
    {
      hand: SECOND_LONER,
      id: 'a-loner-hand-not-the-dealer',
      heading: "A loner hand when you're not the dealer, step by step",
      seats: "East, on your right, is the dealer, so you speak and lead first. Your partner sits opposite; West and East are your opponents.",
      parts: [[0, 'The deal'], [2, 'The call'], [5, 'The play']] as [number, string][],
    },
    {
      hand: DEFENDING_ALONE,
      id: 'defending-alone-hand',
      heading: 'Defending alone, step by step',
      seats: "You're the dealer, and West, on your left, calls trumps. Your partner sits opposite; West and East are your opponents.",
      parts: [[0, 'The deal'], [2, 'The call'], [5, 'The play']] as [number, string][],
    },
  ];
  return (
    <>
      {hands.map(({ hand, id, heading, seats, parts }) => (
        <section key={id} id={id}>
          <h2>{heading}</h2>
          <p>One real deal, played out with a coach&apos;s notes. {seats}</p>
          <div className="guide-page-actions">
            <a className="btn btn-primary" href={`/#${hand.id}`}>
              Play this hand yourself
            </a>
          </div>
          <Walkthrough hand={hand} parts={[...parts, [hand.lessons.length - 1, 'The score']]} />
        </section>
      ))}
    </>
  );
}

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function goingAlonePage(css: string, today: string): string {
  const main = renderToStaticMarkup(<GoingAlone page onBack={() => {}} onGo={() => {}} walkthrough={<LonerHands />} />)
    .replace('<main class="rules why going-alone">', '<main class="rules why going-alone guide-page">')
    .replace(/<\/main>$/, `${PAGE_FOOTER}</main>`);
  return pageShell(
    { url: ALONE_URL, title: ALONE_TITLE, description: ALONE_DESCRIPTION, shareTitle: 'Going Alone in Euchre', published: '2026-12-20' },
    main,
    css,
    today,
  );
}
