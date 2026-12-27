/** @jsxRuntime automatic */
// Going alone as a page of its own, propereuchre.com/going-alone/: the topic people search for most
// (Search Console, Dec 2026). It's the app's own Going alone page (src/learn/GoingAlone.tsx)
// rendered to plain HTML at build time (see vite.config.ts), with "Your first loner" written out from
// its script (src/learn/firstLoner.ts), so the two can't drift apart.
import { renderToStaticMarkup } from 'react-dom/server';
import { GoingAlone } from '../src/learn/GoingAlone.tsx';
import { FIRST_LONER } from '../src/learn/firstLoner.ts';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';
import { Walkthrough } from './walkthrough.tsx';

export const ALONE_URL = 'https://propereuchre.com/going-alone/';
export const ALONE_TITLE = 'Going Alone in Euchre: When to Drop Your Partner';
export const ALONE_DESCRIPTION =
  'Going alone in Euchre: the four times you can drop your partner, what a loner scores, and when it pays, tested over thousands of hands.';

/** The sections of the walkthrough: the lesson each starts at. */
const PARTS: [number, string][] = [
  [0, 'The deal'],
  [3, 'The call'],
  [5, 'The play'],
  [FIRST_LONER.lessons.length - 1, 'The score'],
];

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function goingAlonePage(css: string, today: string): string {
  const main = renderToStaticMarkup(<GoingAlone page onBack={() => {}} onGo={() => {}} walkthrough={<Walkthrough hand={FIRST_LONER} parts={PARTS} />} />)
    .replace('<main class="rules why going-alone">', '<main class="rules why going-alone guide-page">')
    .replace(/<\/main>$/, `${PAGE_FOOTER}</main>`);
  return pageShell(
    { url: ALONE_URL, title: ALONE_TITLE, description: ALONE_DESCRIPTION, shareTitle: 'Going Alone in Euchre', published: '2026-12-20' },
    main,
    css,
    today,
  );
}
