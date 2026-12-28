// propereuchre.com/history/: every claim labelled and sourced.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The page is TSX, which the test runner can't load, so these check the built page. Run after `npm run build`.
let page = '';
try {
  page = readFileSync(new URL('../dist/history/index.html', import.meta.url), 'utf8');
} catch {
  /* not built yet */
}
const skip = page ? false : 'run npm run build first';

test('the history page: short enough title and description, and every contents link works', { skip }, () => {
  assert.ok(page.match(/<title>(.*?)<\/title>/)![1]!.length <= 60);
  assert.ok(page.match(/name="description" content="(.*?)"/)![1]!.length <= 155);
  for (const m of page.matchAll(/href="#([^"]+)"/g)) assert.ok(page.includes(`id="${m[1]}"`), m[1]);
});

test('every labelled claim links to a source, except the ones that say nobody knows', { skip }, () => {
  const claims = page.split('<div class="h-claim').slice(1).map((c) => c.split('</div>')[0]!);
  assert.ok(claims.length > 20);
  const bare = claims.filter((c) => !c.includes('href="https://')).map((c) => c.match(/<\/span> (.*?)<\/h3>/)![1]);
  assert.deepEqual(bare, ['Did they help it spread?']);
});

test('every source in the list is used in the text, and all are secure links', { skip }, () => {
  const [text, list] = page.split('id="h-sources"');
  const urls = [...list!.matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(urls.length > 30);
  for (const u of urls) {
    assert.ok(u.startsWith('https://'), u);
    assert.ok(text!.includes(`href="${u}"`), `${u} is listed but never cited`);
  }
});
