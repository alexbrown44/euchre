// propereuchre.com/guide/: the strategy guide as a page of its own, for search engines.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guidePage, GUIDE_DESCRIPTION, GUIDE_TITLE } from '../scripts/guide-page.ts';

const source = readFileSync(new URL('../../STRATEGY_GUIDE.md', import.meta.url), 'utf8');
const page = guidePage(source, '/assets/index-test.css', '2026-12-14');

test('the guide page has its own title, description and address', () => {
  assert.ok(page.includes(`<title>${GUIDE_TITLE}</title>`));
  assert.ok(page.includes(`<meta name="description" content="${GUIDE_DESCRIPTION}" />`));
  assert.ok(page.includes('<link rel="canonical" href="https://propereuchre.com/guide/" />'));
  assert.ok(page.includes('<link rel="stylesheet" href="/assets/index-test.css" />'));
  // Short enough for Google to show in full.
  assert.ok(GUIDE_TITLE.length <= 60, `title is ${GUIDE_TITLE.length} characters`);
  assert.ok(GUIDE_DESCRIPTION.length <= 150, `description is ${GUIDE_DESCRIPTION.length} characters`);
});

test('every section of the guide is on the page, and every contents link finds its section', () => {
  const sections = [...source.matchAll(/^## (.+)$/gm)].length;
  const links = [...page.matchAll(/<nav aria-label="Guide sections">(.*?)<\/nav>/gs)][0]![1]!.match(/href="#([^"]+)"/g)!;
  assert.equal(links.length, sections);
  for (const l of links) assert.ok(page.includes(`id="${l.slice(7, -1)}"`), l);
});

test('the structured data is valid JSON describing an article', () => {
  const json = page.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]!;
  const data = JSON.parse(json) as { '@type': string; headline: string; dateModified: string };
  assert.equal(data['@type'], 'Article');
  assert.equal(data.headline, GUIDE_TITLE);
  assert.equal(data.dateModified, '2026-12-14');
});

test('the house-rules link points at the app, not at a file in the repository', () => {
  assert.ok(!page.includes('EUCHRE_RULES.md'));
  assert.ok(page.includes('<a href="/rules/">our house rules</a>'));
});

test('every section link from before the guide was reorganized still works, once', () => {
  const old = [
    'how-to-read-this-guide', 'two-kinds-of-explanation', 'terms', 'the-numbers', 'your-hand-comes-first', 'the-one-page-card',
    'round-one', 'round-two', 'the-dealer-s-loner', 'the-benny-turned-up', 'after-the-call', 'the-discard', 'card-play',
    'by-the-score', 'don-t-be-afraid-of-being-euchred', '1-round-one-ordering-up-and-picking-up',
    'the-big-idea-ordering-up-hands-the-dealer-a-trump', 'left-of-dealer', 'dealer-s-partner-up-and-down', 'right-of-dealer',
    'dealer', 'the-dealer-s-loner-2', 'the-benny-turned-up-the-blind-call', '2-round-two-naming-trump',
    'non-dealing-team-left-and-right-of-dealer-make-next-but-with-3', 'dealing-team-dealer-s-partner-against-colour-avoid-next',
    'the-dealer-last-to-speak', 'going-alone-in-round-two', '3-after-trump-is-made-defending-alone-taking-over-answering',
    'who-drops-first-matters', '4-the-dealer-s-discard', '5-card-play', 'the-makers-opening-lead', 'the-defenders-opening-lead',
    'later-leads', 'trumping-in', 'which-trump-to-win-with', 'throwing-off', 'let-it-go', '6-loner-hands', 'when-you-re-the-loner',
    'defending-against-a-loner', 'makers-against-a-lone-defender-don-t-draw', 'the-lone-defender-s-own-leads',
    '7-playing-to-the-score', '8-worked-examples', 'dealer-with-q-10-9-of-trumps-counting-the-upcard',
    'dealer-with-the-right-bower-plus-one-trump', 'dealer-with-3-trumps-two-aces-or-one-suit-ace-high', 'benny-right-left-by-seat',
    '9-surprises-what-the-tests-overturned-or-sharpened', '10-how-we-know-and-the-limits',
  ];
  for (const id of old) assert.equal(page.split(`id="${id}"`).length - 1, 1, id);
});

test('the evidence is folded away, and every fold is closed off', () => {
  const open = page.match(/<details class="evidence">/g)!.length;
  assert.equal(open, [...source.matchAll(/^<details>/gm)].length);
  assert.ok(open >= 25);
  // No heading may sit inside a fold: a link to it would lead to hidden text.
  for (const [, inside] of page.matchAll(/<details class="evidence">(.*?)<\/details>/gs)) assert.ok(!/<h[23]|<details/.test(inside!));
  assert.ok(!page.includes('&lt;details'));
});
