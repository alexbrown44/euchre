// A coached hand on the table ("Your first hand", "Your first loner"…). The coach explains each step;
// you make your own calls and play your own cards, and the coach steers you if you try something else.
import { useEffect, useMemo, useState } from 'react';
import { cardId, sortHand, SUITS, SUIT_NAME, SUIT_SYMBOL, type Card, type Suit } from '../../../engine/src/cards.ts';
import type { Seat } from '../../../engine/src/deal.ts';
import { sittingOut as sittingOutOf, turnedDownSuit, type BidAction } from '../../../engine/src/bidding.ts';
import { isLegalPlay, ledSuit } from '../../../engine/src/play.ts';
import { CardView } from '../ui/CardView.tsx';
import { actionKey } from './bidding.ts';
import { tableAt, type CoachedHand as Hand } from './coachedHand.ts';
import { markDone } from './progress.ts';
import { SuitText } from './SuitText.tsx';
import { Picture } from './FirstHandPicture.tsx';

const NAMES = ['You', 'West', 'Partner', 'East'] as const;
const POS = ['bottom', 'left', 'top', 'right'] as const;
const ONE: Record<Suit, string> = { S: 'spade', H: 'heart', D: 'diamond', C: 'club' };
/** How long each other player takes, so you can follow the moves. */
const MOVE_MS = 850;

export function CoachedHand({ hand: script, onBack, onGo }: { hand: Hand; onBack: () => void; onGo: (route: string) => void }) {
  const { deal, lessons } = script;
  const [step, setStep] = useState(0);
  const [applied, setApplied] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const lesson = lessons[step]!;
  const before = lesson.before ?? [];
  const t = useMemo(() => tableAt(script, step, applied), [script, step, applied]);
  const busy = applied < before.length;
  const last = step === lessons.length - 1;
  const dealt = step >= script.dealtFrom;

  // The other players move one at a time, then the coach speaks.
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setApplied((a) => a + 1), applied === 0 ? 450 : MOVE_MS);
    return () => clearTimeout(id);
  }, [busy, applied]);

  useEffect(() => {
    if (last) markDone(script.id);
  }, [last, script.id]);

  const next = () => {
    if (last) return;
    setStep((s) => s + 1);
    setApplied(0);
    setWrong(null);
  };
  const restart = () => {
    setStep(0);
    setApplied(0);
    setWrong(null);
  };

  const you = busy ? undefined : lesson.you;
  const wantBid = you && 'bid' in you ? you : null;
  // The card to tap: to play, or to throw away after picking up.
  const discarding = wantBid?.bid.type === 'discard';
  const wantCard = you && 'card' in you ? you : wantBid?.bid.type === 'discard' ? { card: cardId(wantBid.bid.card), wrong: wantBid.wrong } : null;

  const onBid = (a: BidAction) => {
    if (!wantBid) return;
    if (actionKey(a) === actionKey(wantBid.bid)) next();
    else setWrong(wantBid.wrong);
  };
  const onCard = (c: Card) => {
    if (!wantCard) return;
    if (cardId(c) === wantCard.card) return next();
    if (t.play && !isLegalPlay(t.play, c)) {
      const led = ledSuit(t.play)!;
      setWrong(`You have a ${ONE[led]}, so you must play one. That's the golden rule: follow suit whenever you can.`);
    } else setWrong(wantCard.wrong);
  };

  const trump = t.bidding.trump;
  const hand = sortHand(t.play ? t.play.hands[0]! : t.bidding.hands[0]!, trump);
  const cardsHeld = (seat: Seat) => (t.play ? t.play.hands[seat]!.length : t.bidding.hands[seat]!.length);
  const trick = t.play
    ? t.play.current.plays.length > 0
      ? { plays: t.play.current.plays, winner: null as Seat | null }
      : lesson.review && t.play.tricks.length > 0
        ? t.play.tricks[t.play.tricks.length - 1]!
        : null
    : null;

  const sittingOut = sittingOutOf(t.bidding);
  const isDealer = deal.dealer === 0;

  // What each player last said, shown until the cards are played.
  const said = (seat: Seat): string | null => {
    if (t.play && (t.play.tricks.length > 0 || t.play.current.plays.length > 0)) return null;
    const ev = [...t.bidding.history].reverse().find((e) => e.seat === seat && e.action.type !== 'discard');
    if (!ev) return null;
    const a = ev.action;
    if (a.type === 'pass') return 'Pass';
    if (a.type === 'name') return `${SUIT_NAME[a.suit]}${a.alone ? ', alone' : ''}`;
    if (a.type === 'orderUp') return `${seat === deal.dealer ? 'Pick it up' : 'Order it up'}${a.alone ? ', alone' : ''}`;
    return null;
  };

  return (
    <div className="game tut">
      <header className="topbar">
        <button type="button" className="btn btn-ghost" onClick={onBack} aria-label="Back">
          ←
        </button>
        <div className="tut-title">
          <h1 className="tut-heading">{script.title}</h1>
          <span className="tut-progress">
            Step {step + 1} of {lessons.length}
          </span>
        </div>
        <div className={`score trump-box ${trump ? '' : 'trump-box-empty'}`} aria-label={trump ? `${SUIT_NAME[trump]} are trumps` : 'No trumps yet'}>
          <span className="score-label">Trumps</span>
          <span className={`trump-box-sym ${trump ? `suit-${trump}` : ''}`}>{trump ? SUIT_SYMBOL[trump] : '–'}</span>
        </div>
      </header>

      <div className="felt">
        {([1, 2, 3] as Seat[]).map((seat) => (
          <div key={seat} className={`seat seat-${POS[seat]} ${seat === deal.dealer ? 'seat-dealer' : ''} ${(t.play ? t.play.turn : t.bidding.turn) === seat && busy ? 'seat-active' : ''} ${sittingOut.includes(seat) ? 'seat-out' : ''}`}>
            <div className="seat-name">
              {NAMES[seat]}
              {seat === deal.dealer && <span className="chip chip-dealer">Dealer</span>}
              {sittingOut.includes(seat) && <span className="chip chip-out">Sitting out</span>}
            </div>
            <div className="seat-cards">
              {dealt && Array.from({ length: cardsHeld(seat) }, (_, i) => <CardView key={i} faceDown size="small" />)}
            </div>
            {said(seat) && <div className="bubble">{said(seat)}</div>}
          </div>
        ))}
        <div className="centre">
          {t.play ? (
            <div className="trick">
              {trick?.plays.map((p) => (
                <div key={p.seat} className={`trick-card at-${POS[p.seat]} ${trick.winner === p.seat ? 'trick-winner' : ''}`}>
                  <CardView card={p.card} size="table" />
                </div>
              ))}
              {trick?.winner != null && (
                <div className="trick-hint trick-won">{trick.winner === 0 ? 'You win the trick' : `${NAMES[trick.winner]} wins the trick`}</div>
              )}
              {last && (
                <div className="tut-result">
                  <span className="tut-result-big">{script.result.big}</span>
                  <span>{script.result.text}</span>
                </div>
              )}
              <div className="tricks-count">
                Tricks: Us {t.play.tricksWon[0]} · Them {t.play.tricksWon[1]}
              </div>
            </div>
          ) : (
            dealt && t.bidding.phase !== 'discard' && (
              <div className="kitty">
                {t.bidding.phase === 'round1' ? (
                  <CardView card={deal.upcard} size="table" />
                ) : (
                  <div className="turned-down">
                    <CardView card={deal.upcard} size="table" dimmed />
                    <span>turned down</span>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>

      <section className="coach" aria-live="polite">
        <img className="coach-logo" src="/logo.svg" alt="" width={34} height={34} />
        <div className="coach-body">
          {busy ? (
            <p className="coach-wait">{NAMES[(t.play ? t.play.turn : t.bidding.turn) ?? 0]} is thinking…</p>
          ) : (
            <>
              {lesson.say.split('\n\n').map((para, i) => (
                <p key={i}>
                  <SuitText text={para} />
                </p>
              ))}
              {lesson.show && <Picture show={lesson.show} />}
              {wrong && (
                <p className="coach-wrong" role="alert">
                  <SuitText text={wrong} />
                </p>
              )}
              {!you && !last && (
                <button type="button" className="btn btn-primary coach-next" onClick={next}>
                  Next
                </button>
              )}
              {last && (
                <div className="coach-end">
                  <p className="coach-end-title">Where next?</p>
                  <div className="next-list">
                    {script.next.map((n, i) => (
                      <button key={n.route} type="button" className={`next-item ${i === 0 ? 'next-item-main' : ''}`} onClick={() => onGo(n.route)}>
                        <span className="next-item-title">{n.title}</span>
                        <span className="next-item-blurb">{n.blurb}</span>
                      </button>
                    ))}
                  </div>
                  <div className="next-links">
                    <button type="button" className="btn-link" onClick={restart}>
                      Play this hand again
                    </button>
                    <button type="button" className="btn-link" onClick={() => onGo('learn')}>
                      Back to Learn &amp; improve
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <div className={`hand ${hand.length > 5 ? 'hand-six' : ''}`}>
        {dealt &&
          hand.map((c) => {
            const id = cardId(c);
            const legal = !!wantCard && (discarding || (!!t.play && isLegalPlay(t.play, c)));
            return (
              <div key={id} className={wantCard?.card === id ? 'tut-suggest' : ''}>
                <CardView card={c} size="hand" playable={legal} dimmed={!!wantCard && !legal} tapAlways={!!wantCard} onClick={() => onCard(c)} />
              </div>
            );
          })}
      </div>

      <div className="controls">
        {wantBid && t.bidding.phase === 'round1' && (
          <>
            <button type="button" className={`btn ${actionKey(wantBid.bid) === 'pass' ? 'tut-suggest-btn' : ''}`} onClick={() => onBid({ type: 'pass' })}>
              Pass
            </button>
            <button type="button" className="btn" onClick={() => onBid({ type: 'orderUp', alone: false })}>
              {isDealer ? 'Pick it up' : 'Order it up'}
            </button>
            {actionKey(wantBid.bid) === 'orderUp-alone' && (
              <button type="button" className="btn btn-alone tut-suggest-btn" onClick={() => onBid({ type: 'orderUp', alone: true })}>
                {isDealer ? 'Pick it up, alone' : 'Order it up, alone'}
              </button>
            )}
          </>
        )}
        {wantBid && t.bidding.phase === 'afterCall' && (
          <>
            <button type="button" className="btn btn-alone tut-suggest-btn" onClick={() => onBid({ type: 'goAlone' })}>
              Defend alone
            </button>
            <button type="button" className="btn" onClick={() => onBid({ type: 'pass' })}>
              Pass
            </button>
          </>
        )}
        {wantBid && t.bidding.phase === 'round2' && (
          <div className="suit-buttons">
            {SUITS.filter((s) => s !== turnedDownSuit(t.bidding)).map((suit) => (
              <button
                key={suit}
                type="button"
                className={`btn suit-btn suit-${suit} ${actionKey(wantBid.bid) === `name-${suit}` ? 'tut-suggest-btn' : ''}`}
                onClick={() => onBid({ type: 'name', suit, alone: false })}
              >
                <span className="suit-btn-sym">{SUIT_SYMBOL[suit]}</span>
                <span className="suit-btn-name">{SUIT_NAME[suit]}</span>
              </button>
            ))}
            <button type="button" className="btn" onClick={() => onBid({ type: 'pass' })}>
              Pass
            </button>
            {wantBid.bid.type === 'name' && wantBid.bid.alone && (
              <button type="button" className="btn btn-alone tut-suggest-btn tut-alone-btn" onClick={() => onBid(wantBid.bid)}>
                {SUIT_NAME[wantBid.bid.suit]}, alone
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
