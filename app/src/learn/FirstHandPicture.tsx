/** @jsxRuntime automatic */
// (The note above: the build config also compiles this file, for propereuchre.com/learn/, and needs telling.)
// The pictures the coach shows in "Your first hand": the pack, the trump ladders and the scoring.
import type { Show } from './coachedHand.ts';
import { SuitText } from './SuitText.tsx';

function Mini({ text, note, mine }: { text: string; note?: string; mine?: boolean }) {
  return (
    <span className={`mini ${mine ? 'mini-mine' : ''}`}>
      <span className="mini-card">
        <SuitText text={text} />
      </span>
      {note && <span className="mini-note">{note}</span>}
    </span>
  );
}

/** The trumps from highest to lowest, with hearts or diamonds as trumps; `yours` get a gold edge. */
export function Ladder({ trump, yours = [] }: { trump: 'hearts' | 'diamonds'; yours?: string[] }) {
  const [t, o] = trump === 'hearts' ? ['♥', '♦'] : ['♦', '♥'];
  const ladder: [string, string?][] = [['★', 'Benny'], [`J${t}`, 'Right'], [`J${o}`, 'Left'], [`A${t}`], [`K${t}`], [`Q${t}`], [`10${t}`], [`9${t}`]];
  return (
    <>
      <div className="minis" aria-label={`Trumps from highest to lowest, with ${trump} as trumps`}>
        {ladder.map(([text, note]) => (
          <Mini key={text} text={text} note={note} mine={yours.includes(text)} />
        ))}
      </div>
      <p className="mini-key">Highest on the left.{yours.length > 0 && ' Gold edge: in your hand.'}</p>
    </>
  );
}

export function Picture({ show }: { show: Show }) {
  if (show === 'pack') {
    return (
      <div className="minis" aria-label="The pack: 9 to Ace in each suit, and the Benny">
        {(['♠', '♥', '♦', '♣'] as const).map((s) => (
          <Mini key={s} text={`9–A ${s}`} note="6 cards" />
        ))}
        <Mini text="★" note="Benny" />
      </div>
    );
  }
  if (show === 'ladder-hearts') return <Ladder trump="hearts" yours={['J♦', 'A♥', '9♥']} />;
  if (show === 'ladder-diamonds') return <Ladder trump="diamonds" yours={['J♦']} />;
  return (
    <table className="coach-score">
      <tbody>
        <tr><td>Makers take 3 or 4 tricks</td><td>1 point</td></tr>
        <tr><td>Makers take all 5 (a march)</td><td>2 points</td></tr>
        <tr><td>Makers take fewer than 3 (euchred)</td><td>2 to the other team</td></tr>
      </tbody>
    </table>
  );
}
