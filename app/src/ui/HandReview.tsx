// Hand review: after a hand, each of your calls and cards, what each choice was worth, and which
// ones cost you points. Decisions are checked one at a time so the list fills in as you watch.
import { useEffect, useMemo, useState } from 'react';
import type { Seat } from '../../../engine/src/deal.ts';
import type { TableState } from '../game/table.ts';
import { checkTurn, turnsOf, type Decision } from '../learn/review.ts';
import { pts } from '../learn/bidding.ts';
import { SuitText } from '../learn/SuitText.tsx';

const BADGE: Record<Decision['verdict'], string> = { best: '✔ Best', close: '≈ Close', costly: '✗ Costly', guide: "The guide's move" };

export function HandReview({ table, me, onClose }: { table: TableState; me: Seat; onClose: () => void }) {
  const turns = useMemo(() => turnsOf(table, me), [table, me]);
  const [done, setDone] = useState<Decision[]>([]);

  // Check one decision per tick, so the screen stays responsive and fills in as it goes.
  useEffect(() => {
    let cancelled = false;
    const results: Decision[] = [];
    const step = (i: number) => {
      if (cancelled || i >= turns.length) return;
      results.push(checkTurn(turns[i]!, me, table.seed * 100 + table.handNumber * 10 + i));
      setDone([...results]);
      setTimeout(() => step(i + 1), 0);
    };
    const t = setTimeout(() => step(0), 30);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [turns, me, table]);

  const finished = done.length === turns.length;
  const costly = done.filter((d) => d.verdict === 'costly');
  const lost = costly.reduce((a, d) => a + d.cost, 0);
  const beaten = done.filter((d) => d.verdict === 'guide').length;
  const beatenNote = beaten === 0 ? '' : ` ${beaten === 1 ? 'Once' : `${beaten} times`}, you made the guide's move and this exact position favoured another choice: not counted as a mistake.`;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Hand review" onClick={onClose}>
      <div className="sheet review" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Hand review</h2>
          <img className="sheet-logo" src="/logo.svg" alt="" width={44} height={44} />
        </div>
        {turns.length === 0 ? (
          <p>You had no real choices this hand: every turn had only one legal move.</p>
        ) : (
          <p className="review-summary" role="status">
            {!finished
              ? `Checking your decisions… ${done.length} of ${turns.length}`
              : costly.length === 0
              ? `${turns.length} decision${turns.length === 1 ? '' : 's'} checked: none cost you points. Well played.${beatenNote}`
              : `${turns.length} decisions checked: ${costly.length} cost you points, about ${lost.toFixed(2)} a hand in all.${beatenNote}`}
          </p>
        )}

        <ol className="review-list">
          {done.map((d, i) => (
            <li key={i} className={`review-item review-${d.verdict === 'guide' ? 'guidemove' : d.verdict}`}>
              <details open={d.verdict === 'costly' || d.verdict === 'guide'}>
                <summary>
                  <span className="review-when">{d.when}</span>
                  <span className="review-did">
                    <SuitText text={d.did} />
                  </span>
                  <span className="review-badge">
                    {BADGE[d.verdict]}
                    {d.verdict === 'costly' && ` −${d.cost.toFixed(2)}`}
                  </span>
                </summary>
                <table className="bid-results">
                  <caption>
                    Average points per hand for your team{d.capped && ', counting only points that can still win the game'}
                  </caption>
                  <tbody>
                    {d.options.map((o) => (
                      <tr key={o.key} className={o.key === d.yourKey ? 'bid-chosen' : ''}>
                        <td>
                          <SuitText text={o.label} />
                          {o.key === d.yourKey && <span className="bid-you"> your choice</span>}
                        </td>
                        <td className="num">{pts(o.mean)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {d.verdict === 'guide' ? (
                  <div className="review-guide">
                    <p>
                      <strong>You made the guide&apos;s move.</strong> In this exact position the best choice was{' '}
                      <strong><SuitText text={d.options[0]!.label} /></strong>, by {d.cost.toFixed(2)} points a hand. The guide&apos;s rules of thumb are averages over many hands, so now and
                      then one position goes the other way. The rule is still the right habit.
                    </p>
                  </div>
                ) : d.guide && (
                  <div className="review-guide">
                    <p>
                      <strong>The guide:</strong> <SuitText text={d.guide.what} />.
                    </p>
                    {d.guide.why.map((w) => (
                      <p key={w}>
                        <SuitText text={w} />
                      </p>
                    ))}
                  </div>
                )}
              </details>
            </li>
          ))}
        </ol>

        {finished && turns.length > 0 && (
          <p className="hint review-method">
            Each decision was checked from what you knew at the time: the cards you couldn't see were dealt {done[0]?.samples ?? 0}{' '}
            or so different ways (for calls, keeping only deals that fit the other calls), and the hand was played out after each
            choice by quick rule-based players. Gaps under 0.1 points a hand, or within the measuring error, count as close.
            It's a good guide, not the last word: the quizzes use slower, stronger players.
          </p>
        )}
        <button type="button" className="btn sheet-close" onClick={onClose}>
          Back to the hand result
        </button>
      </div>
    </div>
  );
}
