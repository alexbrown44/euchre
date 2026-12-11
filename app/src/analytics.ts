// Page views, counted anonymously by GoatCounter (no cookies, nothing personal kept).
// The app changes pages within one web page (#guide, #play...), so each page is counted
// here as its own path (/guide, /play) rather than letting GoatCounter count only the first.
// Only the live site counts: nothing is loaded while developing or testing.

const ENDPOINT = 'https://propereuchre.goatcounter.com/count';

interface GoatCounter {
  count: (vars: { path: string; title?: string }) => void;
}

let waiting: string[] = [];
let started = false;

function counter(): GoatCounter | undefined {
  return (window as unknown as { goatcounter?: Partial<GoatCounter> }).goatcounter?.count
    ? ((window as unknown as { goatcounter: GoatCounter }).goatcounter)
    : undefined;
}

function start(): void {
  started = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = ENDPOINT;
  // We count each page ourselves, so GoatCounter shouldn't count the first one on load.
  s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  s.onload = () => {
    const gc = counter();
    if (gc) waiting.forEach((path) => gc.count({ path }));
    waiting = [];
  };
  document.head.appendChild(s);
}

/** Count a view of the page at this route ('' is the front page). */
export function countPage(route: string): void {
  if (!import.meta.env.PROD || typeof window === 'undefined') return;
  // GoatCounter's own "don't count this device" switch: not a page of ours.
  if (route === 'toggle-goatcounter') return;
  // Your record's own pages are counted as the record page only: which of your groups you open is yours.
  const path = '/' + (route.startsWith('record/') ? 'record' : route);
  const gc = counter();
  if (gc) return gc.count({ path });
  waiting.push(path);
  if (!started) start();
}
