/** @jsxRuntime automatic */
// (The note above: the build config also compiles this file, for propereuchre.com/learn/, and needs telling.)
// What kind of thing each Learn option is: an icon and a short label, the same on the app's Learn
// screen and on propereuchre.com/learn/. The label always goes with the icon, so nothing rests on colour.
import type { ReactNode } from 'react';

export type Kind = 'read' | 'hand' | 'quiz' | 'game' | 'progress';

export const KIND_LABEL: Record<Kind, string> = {
  read: 'Read',
  hand: 'Coached hand',
  quiz: 'Quiz',
  game: 'Full game',
  progress: 'Your progress',
};

const DRAWING: Record<Kind, ReactNode> = {
  // An open book.
  read: <path d="M12 6.6C9.9 5.1 7 4.6 3.4 5v13.2c3.6-.4 6.5.1 8.6 1.6 2.1-1.5 5-2 8.6-1.6V5C17 4.6 14.1 5.1 12 6.6zM12 6.6v13.2" />,
  // Two cards, a diamond on the front one.
  hand: (
    <>
      <path d="M9.4 5.6 5 6.9a1.6 1.6 0 0 0-1.1 2l2.7 9.2a1.6 1.6 0 0 0 1.9 1.1" />
      <rect x="10" y="3.6" width="10.4" height="15.2" rx="1.8" />
      <path d="m15.2 8 2.3 3.2-2.3 3.2-2.3-3.2z" fill="currentColor" stroke="none" />
    </>
  ),
  quiz: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M9.4 9.7a2.7 2.7 0 1 1 4 2.4c-.9.5-1.4 1-1.4 1.9" />
      <circle cx="12" cy="16.7" r="1.15" fill="currentColor" stroke="none" />
    </>
  ),
  // Play.
  game: <path d="M7.5 5.2v13.6L18.8 12z" fill="currentColor" />,
  // A target.
  progress: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <circle cx="12" cy="12" r="4.8" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
};

export function KindIcon({ kind }: { kind: Kind }) {
  return (
    <span className={`kind-icon kind-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {DRAWING[kind]}
      </svg>
    </span>
  );
}

/** The key above the list: each kind that's in it, once, in order of first appearance. */
export function KindKey({ kinds }: { kinds: Kind[] }) {
  return (
    <ul className="kind-key" aria-label="Kinds of lesson">
      {[...new Set(kinds)].map((k) => (
        <li key={k}>
          <KindIcon kind={k} />
          {KIND_LABEL[k]}
        </li>
      ))}
    </ul>
  );
}

/** "3 · Coached hand", above an option's title. */
export function KindLine({ kind, step }: { kind: Kind; step: number }) {
  return (
    <span className={`kind-line kind-${kind}`}>
      {step} · {KIND_LABEL[kind]}
    </span>
  );
}
