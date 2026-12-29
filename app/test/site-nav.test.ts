// The menu at the top of every page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageShell } from '../scripts/page-shell.ts';
import { NAV_SCREENS, SITE_LINKS } from '../src/ui/siteNav.ts';

test('each page of its own shows the way home and all six links, and marks only its own', () => {
  for (const l of SITE_LINKS.filter((x) => x.id !== 'play')) {
    const html = pageShell({ url: `https://propereuchre.com${l.page}`, title: 't', description: 'd', shareTitle: 's', published: '2026-12-29' }, '<main></main>', '/a.css', '2026-12-29');
    const nav = html.match(/<nav class="site-nav".*?<\/nav>/s)![0];
    assert.equal(nav.match(/<a /g)!.length, 7);
    assert.match(nav, /class="nav-home" href="\/"/);
    assert.deepEqual([...nav.matchAll(/href="([^"]+)" aria-current="page"/g)].map((m) => m[1]), [l.page]);
  }
});

test('games, coached hands and quizzes have no menu', () => {
  for (const s of ['play', 'practice', 'review-game', 'first-hand', 'first-loner', 'second-loner', 'defending-alone', 'defending', 'quiz']) assert.ok(!(s in NAV_SCREENS), s);
});
