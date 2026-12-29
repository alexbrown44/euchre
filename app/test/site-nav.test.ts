// The menu at the top of every page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('each page of its own has one main heading, in the green banner', { skip: !existsSync('dist/history/index.html') && 'not built' }, () => {
  for (const p of ['learn', 'rules', 'guide', 'going-alone', 'history']) {
    const html = readFileSync(`dist/${p}/index.html`, 'utf8');
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, p);
    assert.match(html, /<section class="learn-hero">\s*<div>\s*<h1>/, p);
  }
});

test('Going alone offers its three coached hands before the long read, each with its written-out version', { skip: !existsSync('dist/going-alone/index.html') && 'not built' }, () => {
  const html = readFileSync('dist/going-alone/index.html', 'utf8');
  for (const [route, id] of [['first-loner', 'a-loner-hand'], ['second-loner', 'a-loner-hand-not-the-dealer'], ['defending-alone', 'defending-alone-hand']]) {
    const card = html.indexOf(`class="learn-item" href="/#${route}"`);
    assert.ok(card > 0 && card < html.indexOf('Why do it? The points'), route);
    assert.ok(html.includes(`href="#${id}"`) && html.includes(`<section id="${id}"`), id!);
  }
});
