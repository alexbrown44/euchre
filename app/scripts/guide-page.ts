// The strategy guide as a page of its own, propereuchre.com/guide/, for search engines and for
// sharing. Inside the app the guide is #guide, which a search engine sees only as the front page,
// and its text appears only once the app has run. This page is plain HTML made from the same
// STRATEGY_GUIDE.md at build time (see vite.config.ts), styled by the app's own stylesheet.
import { guideToHtml } from '../src/learn/guideHtml.ts';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';

export const GUIDE_URL = 'https://propereuchre.com/guide/';
export const GUIDE_TITLE = 'Euchre Strategy Guide: When to Call, Go Alone and Lead';
export const GUIDE_DESCRIPTION =
  'Euchre strategy tested over hundreds of thousands of simulated hands: when to order up, name trump, go alone, what to discard and what to lead.';

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function guidePage(source: string, css: string, today: string): string {
  // The rules link in the guide points at a file in the repository; here it points at the app's rules.
  const doc = guideToHtml(source.replace('[EUCHRE_RULES.md](EUCHRE_RULES.md)', '[our house rules](https://propereuchre.com/rules/)'));
  // Links within propereuchre.com stay in the same tab.
  const html = doc.html.replace(/<a href="https:\/\/propereuchre\.com\/([^"]*)" target="_blank" rel="noopener noreferrer">/g, '<a href="/$1">');
  const contents = doc.headings
    .filter((h) => h.level === 2)
    .map((h) => `<a href="#${h.id}">${h.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a>`)
    .join('');
  const body = `    <main class="rules guide guide-page">
      <header class="rules-bar">
        <a class="btn btn-small rules-back" href="/" aria-label="Proper Euchre: play and learn">←</a>
        <h1>Euchre strategy guide</h1>
      </header>

      <section class="learn-hero">
        <div>
          <h2>Every rule of thumb, with the evidence</h2>
          <p>Tested by simulating hundreds of thousands of hands, playing the same hand out each way.</p>
        </div>
        <img class="learn-hero-logo" src="/logo-mark.svg" alt="" width="56" height="84" />
      </section>

      <section class="rules-key guide-intro">
        <h2>Who this guide is for</h2>
        <p>Players who want to get good at Euchre: when to order up or pass, when to go alone, what to discard and what to lead. None of it is opinion. Each rule was tested by playing the same hand out each way, call or pass, alone or with a partner, this card or that, and measuring which choice scored more.</p>
        <p>It was written for a Cornish pub league, which plays with a Joker (the <strong>Benny</strong>) as the top trump and a few house rules of its own. Most of the advice should carry over to standard Euchre, though it was tested under these rules: ordering up, naming trump in round two, the discard, leads, trumping in and loner play. The parts on the Benny, Up and Down and defending alone are particular to <a href="/rules/">our rules</a>.</p>
        <div class="guide-page-actions">
          <a class="btn btn-primary" href="/#new-game">Play against bots</a>
          <a class="btn" href="/#learn">Quizzes and puzzles</a>
        </div>
      </section>

      <details class="guide-contents" open>
        <summary>Contents</summary>
        <nav aria-label="Guide sections">${contents}</nav>
      </details>

      <article class="guide-body">
${html}
      </article>

      <section class="rules-key guide-intro">
        <h2>Put it into practice</h2>
        <p>Play a game against bots that follow this guide, or test yourself with "Would you call?" and card-play puzzles. Your record checks every call you make against the strongest bot.</p>
        <div class="guide-page-actions">
          <a class="btn btn-primary" href="/#new-game">Play against bots</a>
          <a class="btn" href="/#learn">Quizzes and puzzles</a>
        </div>
      </section>

      ${PAGE_FOOTER}
    </main>`;
  return pageShell(
    { url: GUIDE_URL, title: GUIDE_TITLE, description: GUIDE_DESCRIPTION, shareTitle: 'Euchre Strategy Guide', published: '2026-11-22' },
    body,
    css,
    today,
  );
}
