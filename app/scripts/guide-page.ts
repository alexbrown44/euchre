// The strategy guide as a page of its own, propereuchre.com/guide/, for search engines and for
// sharing. Inside the app the guide is #guide, which a search engine sees only as the front page,
// and its text appears only once the app has run. This page is plain HTML made from the same
// STRATEGY_GUIDE.md at build time (see vite.config.ts), styled by the app's own stylesheet.
import { guideToHtml } from '../src/learn/guideHtml.ts';

export const GUIDE_URL = 'https://propereuchre.com/guide/';
export const GUIDE_TITLE = 'Euchre Strategy Guide: When to Call, Go Alone and Lead';
export const GUIDE_DESCRIPTION =
  'Euchre strategy tested over hundreds of thousands of simulated hands: when to order up, name trump, go alone, what to discard and what to lead.';

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function guidePage(source: string, css: string, today: string): string {
  // The rules link in the guide points at a file in the repository; here it points at the app's rules.
  const doc = guideToHtml(source.replace('[EUCHRE_RULES.md](EUCHRE_RULES.md)', '[our house rules](https://propereuchre.com/#rules)'));
  // Links within propereuchre.com stay in the same tab.
  const html = doc.html.replace(/<a href="https:\/\/propereuchre\.com\/([^"]*)" target="_blank" rel="noopener noreferrer">/g, '<a href="/$1">');
  const contents = doc.headings
    .filter((h) => h.level === 2)
    .map((h) => `<a href="#${h.id}">${h.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a>`)
    .join('');
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
    url: GUIDE_URL,
    mainEntityOfPage: GUIDE_URL,
    image: 'https://propereuchre.com/og-image.png',
    inLanguage: 'en-GB',
    datePublished: '2026-11-22',
    dateModified: today,
    about: { '@type': 'Game', name: 'Euchre' },
    author: { '@type': 'Organization', name: 'Proper Euchre', url: 'https://propereuchre.com/' },
    publisher: { '@type': 'Organization', name: 'Proper Euchre', url: 'https://propereuchre.com/', logo: 'https://propereuchre.com/icon-512.png' },
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0f5c4a" />
    <title>${attr(GUIDE_TITLE)}</title>
    <meta name="description" content="${attr(GUIDE_DESCRIPTION)}" />
    <link rel="canonical" href="${GUIDE_URL}" />
    <link rel="icon" type="image/svg+xml" href="/logo.svg" />
    <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="stylesheet" href="${attr(css)}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Proper Euchre" />
    <meta property="og:title" content="Euchre Strategy Guide" />
    <meta property="og:description" content="${attr(GUIDE_DESCRIPTION)}" />
    <meta property="og:url" content="${GUIDE_URL}" />
    <meta property="og:image" content="https://propereuchre.com/og-image.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Proper Euchre: the chough on the Benny card, on green felt" />
    <meta property="og:locale" content="en_GB" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${json}</script>
    <script data-goatcounter="https://propereuchre.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
  </head>
  <body>
    <main class="rules guide guide-page">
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
        <p>It was written for a Cornish pub league, which plays with a Joker (the <strong>Benny</strong>) as the top trump and a few house rules of its own. Most of the advice should carry over to standard Euchre, though it was tested under these rules: ordering up, naming trump in round two, the discard, leads, trumping in and loner play. The parts on the Benny, Up and Down and defending alone are particular to <a href="/#rules">our rules</a>.</p>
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

      <footer class="home-foot">
        <a class="home-foot-link" href="/">Proper Euchre: play and learn</a>
        <p class="home-foot-line">Built for our Cornish pub league</p>
      </footer>
    </main>
  </body>
</html>
`;
}
