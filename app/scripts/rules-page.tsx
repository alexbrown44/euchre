/** @jsxRuntime automatic */
// The house rules as a page of their own, propereuchre.com/rules/, for search engines and for
// sharing. It's the app's own rules page (src/ui/Rules.tsx) rendered to plain HTML at build time
// (see vite.config.ts), so the two can't drift apart.
import { renderToStaticMarkup } from 'react-dom/server';
import { Rules } from '../src/ui/Rules.tsx';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';

export const RULES_URL = 'https://propereuchre.com/rules/';
export const RULES_TITLE = 'How to Play Cornish Euchre: Rules with the Benny (Joker)';
export const RULES_DESCRIPTION =
  'Euchre rules the Cornish pub-league way: 25 cards with the Joker (the Benny) as top trump, Up and Down, defending alone, scoring and terms.';

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function rulesPage(css: string, today: string): string {
  const main = renderToStaticMarkup(<Rules page onBack={() => {}} />)
    .replace('<main class="rules">', '<main class="rules guide-page">')
    .replace(/<\/main>$/, `${PAGE_FOOTER}</main>`);
  return pageShell(
    { url: RULES_URL, title: RULES_TITLE, description: RULES_DESCRIPTION, shareTitle: 'How to Play Cornish Euchre', published: '2026-11-26' },
    main,
    css,
    today,
  );
}
