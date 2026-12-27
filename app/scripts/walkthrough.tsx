/** @jsxRuntime automatic */
// A coached hand (src/learn/coachedHand.ts) written out move by move, for the pages of their own:
// "Your first hand" and "Defending with your partner" on propereuchre.com/learn/ and the three hands on /going-alone/. Made from the
// same script the app plays, so the two can't drift apart.
import { cardLabel, parseCard, SUIT_NAME } from '../../engine/src/cards.ts';
import type { Trick } from '../../engine/src/play.ts';
import { tableAt, type CoachedHand, type Lesson, type Move } from '../src/learn/coachedHand.ts';
import { Picture } from '../src/learn/FirstHandPicture.tsx';
import { SuitText } from '../src/learn/SuitText.tsx';

const NAMES = ['You', 'West', 'Partner', 'East'] as const;
const label = (id: string) => {
  const c = cardLabel(parseCard(id));
  return c === 'Benny' ? 'the Benny' : c;
};

function list(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** What the other players did before the coach speaks, in words. */
function movesText(moves: Move[]): string | null {
  if (moves.length === 0) return null;
  const first = moves[0]!;
  if ('bid' in first && first.bid.type === 'orderUp') return `${NAMES[first.seat]} picks it up and throws a card away.`; // the dealer
  if ('bid' in first && first.bid.type === 'name') return [`${NAMES[first.seat]} names ${SUIT_NAME[first.bid.suit].toLowerCase()} as trumps.`, movesText(moves.slice(1))].filter(Boolean).join(' ');
  if (moves.every((m) => 'bid' in m && m.bid.type === 'pass')) return `${list(moves.map((m) => NAMES[m.seat]))} ${moves.length === 1 ? 'passes' : 'pass'}.`;
  return moves.map((m) => ('card' in m ? `${NAMES[m.seat]} plays ${label(m.card)}` : `${NAMES[m.seat]} passes`)).join('. ') + '.';
}

function yourText(l: Lesson): string | null {
  if (!l.you) return null;
  if ('card' in l.you) return `You play ${label(l.you.card)}.`;
  const b = l.you.bid;
  switch (b.type) {
    case 'pass': return 'You pass.';
    case 'name': return `You name ${SUIT_NAME[b.suit].toLowerCase()} as trumps${b.alone ? ' and go alone' : ''}.`;
    case 'orderUp': return `You pick it up${b.alone ? ' and go alone' : ''}.`;
    case 'goAlone': return 'You drop your partner and defend alone.';
    case 'discard': return `You throw away the ${cardLabel(b.card)}.`;
  }
}

function trickText(t: Trick, n: number): string {
  const plays = t.plays.map((p) => `${NAMES[p.seat]} ${cardLabel(p.card)}`).join(' · ');
  return `Trick ${n}: ${plays}. ${t.winner === 0 ? 'You win' : `${NAMES[t.winner!]} wins`}.`;
}

/** `parts`: the sections of the walkthrough, each with the lesson it starts at. */
export function Walkthrough({ hand, parts }: { hand: CoachedHand; parts: [number, string][] }) {
  return (
    <>
      {hand.lessons.map((l, i) => {
        const part = parts.find(([at]) => at === i);
        const before = movesText(l.before ?? []);
        const mine = yourText(l);
        const done = l.review ? tableAt(hand, i, (l.before ?? []).length).play : null;
        const trick = done && done.tricks.length > 0 ? done.tricks[done.tricks.length - 1]! : null;
        return (
          <div key={i} className="fh-step">
            {part && <h3>{part[1]}</h3>}
            {i === hand.dealtFrom && (
              <p className="fh-hand">
                <strong>Your cards:</strong> <SuitText text={hand.deal.hands[0]!.map(cardLabel).join(' ')} />
              </p>
            )}
            {before && !trick && (
              <p className="fh-moves">
                <SuitText text={before} />
              </p>
            )}
            {trick && (
              <p className="fh-trick">
                <SuitText text={trickText(trick, done!.tricks.length)} />
              </p>
            )}
            {l.say
              .replace(' Your trumps are now sorted to the left of your hand.', '')
              .split('\n\n')
              .map((para, k) => (
                <p key={k}>
                  <SuitText text={para} />
                </p>
              ))}
            {l.show && <Picture show={l.show} />}
            {mine && (
              <p className="fh-you">
                <SuitText text={mine} />
              </p>
            )}
          </div>
        );
      })}
      <div className="rules-table-wrap">
        <table className="rules-table why-table">
          <caption>All four hands, and the kitty</caption>
          <tbody>
            {hand.deal.hands.map((h, s) => (
              <tr key={s}>
                <th scope="row">{NAMES[s]}</th>
                <td>
                  <SuitText text={h.map(cardLabel).join(' ')} />
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row">Kitty</th>
              <td>
                <SuitText text={hand.deal.kitty.map(cardLabel).join(' ')} /> (the {cardLabel(hand.deal.upcard)} turned up)
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
