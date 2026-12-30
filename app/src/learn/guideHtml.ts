// Turns STRATEGY_GUIDE.md into HTML for the in-app guide. It handles the subset of Markdown the
// guide uses, the same subset as tools/guide-to-html.mjs (which makes the PDF); keep them in step.

export interface GuideHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface GuideDoc {
  title: string;
  html: string;
  headings: GuideHeading[];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const strip = (s: string) => s.replace(/\*\*|\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/** A heading's anchor: "### Left of dealer" → "left-of-dealer". */
export const slug = (s: string) =>
  strip(s)
    .toLowerCase()
    .replace(/\((f\d+(?:, f\d+)*)\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Section links from before the guide was reorganized (30 Dec 2026), and the heading each now
 * leads to, so links from elsewhere and from search engines still work.
 */
export const OLD_ANCHORS: Record<string, string> = {
  'how-to-read-this-guide': 'Terms and numbers',
  'two-kinds-of-explanation': 'What the numbers mean',
  terms: 'More terms',
  'the-numbers': 'What the numbers mean',
  'round-one': 'When to call',
  'round-two': 'When to call',
  'the-benny-turned-up': 'The Benny turned up: the blind call',
  'after-the-call': 'When to go alone',
  'the-discard': "The dealer's discard",
  'card-play': 'Playing the cards',
  '1-round-one-ordering-up-and-picking-up': 'Round one: order up, pick up or pass',
  'the-big-idea-ordering-up-hands-the-dealer-a-trump': 'Round one: order up, pick up or pass',
  'the-dealer-s-loner-2': "The dealer's loner",
  '2-round-two-naming-trump': 'Round two: naming trumps',
  'non-dealing-team-left-and-right-of-dealer-make-next-but-with-3': 'Left or right of the dealer: make next',
  'dealing-team-dealer-s-partner-against-colour-avoid-next': "Dealer's partner: avoid next",
  '3-after-trump-is-made-defending-alone-taking-over-answering': 'Defending alone, and dropping your partner',
  'who-drops-first-matters': 'Should you drop your partner?',
  '4-the-dealer-s-discard': "The dealer's discard",
  '5-card-play': 'Leading',
  '6-loner-hands': 'Going alone',
  '7-playing-to-the-score': 'Playing to the score',
  '8-worked-examples': 'Worked examples',
  'dealer-with-q-10-9-of-trumps-counting-the-upcard': 'Dealer with Q-10-9 of trumps',
  'dealer-with-the-right-bower-plus-one-trump': 'Dealer with the Right Bower and one more',
  'dealer-with-3-trumps-two-aces-or-one-suit-ace-high': 'Dealer with 3 trumps: two Aces, or two cards of one suit?',
  'benny-right-left-by-seat': 'Benny, Right and Left, by seat',
  '9-surprises-what-the-tests-overturned-or-sharpened': 'Surprises: what the tests overturned',
  '10-how-we-know-and-the-limits': 'How we know, and the limits',
};

const inline = (s: string) =>
  esc(s)
    // Web links open in a new tab; links to other files in the repository become plain text.
    .replace(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\((F\d+(?:, F\d+)*)\)/g, '<span class="ref">$1</span>')
    .replace(/♥/g, '<span class="rs-red">♥</span>')
    .replace(/♦/g, '<span class="rs-red">♦</span>');

export function guideToHtml(source: string): GuideDoc {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const headings: GuideHeading[] = [];
  const used = new Set<string>();
  const anchor = (text: string) => {
    let id = slug(text) || 'section';
    for (let n = 2; used.has(id); n++) id = `${slug(text)}-${n}`;
    used.add(id);
    return id;
  };
  /** The old section links that now lead to this heading. */
  const oldLinks = (text: string) => {
    const name = strip(text).replace(/\s*\(F\d+(?:, F\d+)*\)\s*$/, '');
    return Object.entries(OLD_ANCHORS).filter(([, to]) => to === name).map(([id]) => `<span class="old-anchor" id="${id}"></span>`).join('');
  };
  let html = '';
  let title = '';
  let open = false;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (/^# /.test(line)) { title = line.slice(2); i++; continue; }
    if (/^---\s*$/.test(line)) { i++; continue; }
    // "Show the evidence": the numbers behind a rule, folded away.
    const fold = /^<details><summary>(.*)<\/summary>$/.exec(line);
    if (fold) { html += `<details class="evidence"><summary>${inline(fold[1]!)}</summary>`; i++; continue; }
    if (line === '</details>') { html += '</details>'; i++; continue; }
    if (/^## /.test(line)) {
      const text = line.slice(3);
      const id = anchor(text);
      headings.push({ id, text: strip(text), level: 2 });
      if (open) html += '</section>';
      open = true;
      html += `<section class="${/one-page card|ten things/i.test(text) ? 'guide-card' : ''}">${oldLinks(text)}<h2 id="${id}">${inline(text)}</h2>`;
      i++; continue;
    }
    if (/^### /.test(line)) {
      const text = line.slice(4);
      const id = anchor(text);
      headings.push({ id, text: strip(text), level: 3 });
      html += `${oldLinks(text)}<h3 id="${id}">${inline(text)}</h3>`;
      i++; continue;
    }
    if (/^\|/.test(line)) {
      const rows: string[] = [];
      while (i < lines.length && /^\|/.test(lines[i]!)) rows.push(lines[i++]!);
      const cells = (r: string) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(rows[0]!);
      const right = cells(rows[1]!).map((c) => c.endsWith(':'));
      const td = (tag: string, c: string, k: number) => `<${tag}${right[k] ? ' class="num"' : ''}>${inline(c)}</${tag}>`;
      html += '<div class="guide-table"><table><thead><tr>' + head.map((h, k) => td('th', h, k)).join('') + '</tr></thead><tbody>';
      for (const r of rows.slice(2)) html += '<tr>' + cells(r).map((c, k) => td('td', c, k)).join('') + '</tr>';
      html += '</tbody></table></div>';
      continue;
    }
    if (/^\s*- /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items: { text: string; sub: string[] }[] = [];
      while (i < lines.length && (/^\s*- /.test(lines[i]!) || /^\d+\. /.test(lines[i]!))) {
        const l = lines[i]!;
        const text = l.replace(/^\s*(- |\d+\. )/, '');
        if (/^\s{2,}- /.test(l) && items.length) items[items.length - 1]!.sub.push(text);
        else items.push({ text, sub: [] });
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      html += `<${tag}>` + items.map((it) => `<li>${inline(it.text)}${it.sub.length ? '<ul>' + it.sub.map((s) => `<li>${inline(s)}</li>`).join('') + '</ul>' : ''}</li>`).join('') + `</${tag}>`;
      continue;
    }
    if (line.trim() === '') { i++; continue; }
    const para: string[] = [];
    while (i < lines.length && lines[i]!.trim() !== '' && !/^(#|\||\s*- |\d+\. |---|<\/?details>)/.test(lines[i]!)) para.push(lines[i++]!);
    html += `<p>${inline(para.join(' '))}</p>`;
  }
  if (open) html += '</section>';
  // The reason for a rule: "Why" was measured, "Likely why" is reasoning (the guide explains).
  html = html.replace(/<p>((?:Why|Likely why)\b[^:<]*:)/g, '<p class="why"><b>$1</b>');
  return { title, html, headings };
}
