// The frame shared by the site's pages of their own (/guide/, /rules/): plain HTML that search
// engines can read without running the app, styled by the app's built stylesheet.

import { SITE_LINKS } from '../src/ui/siteNav.ts';

export interface PageMeta {
  /** The full address, e.g. https://propereuchre.com/guide/ */
  url: string;
  /** The search-result title (keep to 60 characters). */
  title: string;
  /** The search-result description (keep to about 150 characters). */
  description: string;
  /** The shorter title for shared-link previews. */
  shareTitle: string;
  /** When the text was first published (YYYY-MM-DD). */
  published: string;
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The menu, with this page's own link marked. */
const siteNav = (url: string) =>
  `<nav class="site-nav" aria-label="Main menu"><a class="nav-home" href="/" aria-label="Proper Euchre: front page"><img src="/logo-mark.svg" alt="" width="26" height="39" /></a>${SITE_LINKS.map(
    (l) => `<a${l.id === 'play' ? ' class="nav-play"' : ''} href="${l.page}"${url.endsWith(l.page) ? ' aria-current="page"' : ''}>${l.label}</a>`,
  ).join('')}</nav>`;

/** The whole page: `body` is the content of <body>; `css` the app's stylesheet; `today` the build date. */
export function pageShell(meta: PageMeta, body: string, css: string, today: string): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: meta.title,
    description: meta.description,
    url: meta.url,
    mainEntityOfPage: meta.url,
    image: 'https://propereuchre.com/og-image.png',
    inLanguage: 'en-GB',
    datePublished: meta.published,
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
    <title>${attr(meta.title)}</title>
    <meta name="description" content="${attr(meta.description)}" />
    <link rel="canonical" href="${attr(meta.url)}" />
    <link rel="icon" type="image/svg+xml" href="/logo.svg" />
    <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="stylesheet" href="${attr(css)}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Proper Euchre" />
    <meta property="og:title" content="${attr(meta.shareTitle)}" />
    <meta property="og:description" content="${attr(meta.description)}" />
    <meta property="og:url" content="${attr(meta.url)}" />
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
${siteNav(meta.url)}
${body}
  </body>
</html>
`;
}

/** The footer both pages end with. */
export const PAGE_FOOTER = `<footer class="home-foot">
        <a class="home-foot-link" href="/">Proper Euchre: play and learn</a>
        <p class="home-foot-line">Built for our Cornish pub league</p>
      </footer>`;
