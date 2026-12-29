// The menu at the top of the app's own screens (the list, and which screens have it, is in siteNav.ts).
import type { MouseEvent } from 'react';
import { SITE_LINKS, type SiteLink } from './siteNav.ts';

export function SiteNav({ current, route, onGo }: { current: SiteLink['id'] | null; route: string; onGo: (route: string) => void }) {
  const click = (e: MouseEvent, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opening a new tab
    e.preventDefault();
    if (to !== route) onGo(to);
  };
  // The menu replaces the page's own title line and back arrow (see .rules-bar in styles.css), except on something opened from another screen (a section
  // of the guide or rules, a list of hands), where the arrow goes back to your place.
  const opened = route.includes('/');
  return (
    <nav className={`site-nav${opened ? ' keep-back' : ''}`} aria-label="Main menu">
      <a className="nav-home" href="/" aria-label="Proper Euchre: front page" onClick={(e) => click(e, '')}>
        <img src="/logo-mark.svg" alt="" width={26} height={39} />
      </a>
      {SITE_LINKS.map((l) => (
        <a
          key={l.id}
          className={l.id === 'play' ? 'nav-play' : undefined}
          href={l.route ? `/#${l.route}` : l.page}
          aria-current={l.id !== current ? undefined : l.route === route ? 'page' : 'true'}
          onClick={l.route ? (e) => click(e, l.route!) : undefined}
        >
          {l.label}
        </a>
      ))}
    </nav>
  );
}
