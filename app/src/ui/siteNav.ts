// The menu at the top of every page: one list, used by the app (SiteNav.tsx) and by the pages of their
// own, such as propereuchre.com/rules/ (scripts/page-shell.ts).

export interface SiteLink {
  id: 'learn' | 'rules' | 'guide' | 'going-alone' | 'history' | 'play';
  label: string;
  /** Its address from a page of its own. */
  page: string;
  /** Its route inside the app; null if it only exists as a page of its own. */
  route: string | null;
}

export const SITE_LINKS: SiteLink[] = [
  { id: 'learn', label: 'Learn', page: '/learn/', route: 'learn' },
  { id: 'rules', label: 'Rules', page: '/rules/', route: 'rules' },
  { id: 'guide', label: 'Strategy', page: '/guide/', route: 'guide' },
  { id: 'going-alone', label: 'Going alone', page: '/going-alone/', route: 'going-alone' },
  { id: 'history', label: 'History', page: '/history/', route: null },
  { id: 'play', label: 'Play', page: '/#new-game', route: 'new-game' },
];

/** The app's screens that show the menu, and the link each one lights up (null for none). Games, coached
 *  hands and quizzes aren't here, so nobody leaves one by accident. */
export const NAV_SCREENS: Record<string, SiteLink['id'] | null> = {
  learn: 'learn',
  'why-euchre': 'learn',
  'weak-spots': 'learn',
  rules: 'rules',
  guide: 'guide',
  'going-alone': 'going-alone',
  'new-game': 'play',
  record: null,
  about: null,
};
