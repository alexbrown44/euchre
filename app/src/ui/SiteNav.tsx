// The menu at the top of the app's own screens (the list, and which screens have it, is in siteNav.ts).
import type { MouseEvent } from 'react';
import { SITE_LINKS, type SiteLink } from './siteNav.ts';

export function SiteNav({ current, route, onGo }: { current: SiteLink['id'] | null; route: string; onGo: (route: string) => void }) {
  const click = (e: MouseEvent, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opening a new tab
    e.preventDefault();
    if (to !== route) onGo(to);
  };
  return (
    <nav className="site-nav" aria-label="Main menu">
      {SITE_LINKS.map((l) => (
        <a
          key={l.id}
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
