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
