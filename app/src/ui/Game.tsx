import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cardId, cardLabel, sameCard, SUIT_NAME, SUIT_SYMBOL, SUITS, type Card, type Suit } from '../../../engine/src/cards.ts';
import { leftOf, type Seat } from '../../../engine/src/deal.ts';
import type { BidAction } from '../../../engine/src/bidding.ts';
import { applyBid, applyCard, botMove, clearTrick, nextHand, sayBid, tableView, turnOf, type TableState, type TableView } from '../game/table.ts';
import { makeBot } from '../game/bots.ts';
import { PACE, type Settings } from '../settings.ts';
import { CardView, spokenCard } from './CardView.tsx';
import { coachHint, hintKey, type Hint } from '../learn/coach.ts';
import { actionKey } from '../learn/bidding.ts';
import { SuitText } from '../learn/SuitText.tsx';
import { HandReview } from './HandReview.tsx';
import { Rules } from './Rules.tsx';
import { finishGame, gameCalls, noteDecision, noteHand } from '../record/record.ts';

const ME: Seat = 0;

interface Props {
  initial: TableState;
  settings: Settings;
  onSave: (s: TableState) => void;
  onHome: () => void;
  onNewGame: () => void;
  /** Game menu: end this game without keeping it (only for saved games). */
  onEnd?: () => void;
  /** Game menu: start again from 0–0 with the same settings (defaults to onNewGame). */
  onRestart?: () => void;
  /** Game menu: words for leaving ("Leave for now" for a saved game). */
  leaveLabel?: string;
  /** "Change settings" at the end of a game (defaults to onHome). */
  onSettings?: () => void;
  /** Guided practice: show the coach's hint on your turn. */
  coach?: boolean;
  /** Guided practice: go to another page from the end of the game. */
  onGo?: (route: string) => void;
  /** "See your record" at the end of the game. */
  onRecord?: () => void;
  /**
   * The phone's Back button: the app calls this first, and if a panel (the menu, the calls, the
   * last trick, a hand review) is open, it closes it and returns true, so Back doesn't leave the game.
   */
  panels?: { current: (() => boolean) | null };
}

/** In guided practice: how often your move matched the guide's, and where it didn't. */
interface Tally {
  calls: number;
  callsMatched: number;
  cards: number;
  cardsMatched: number;
  /** "Hand 3: you said “Order it up”; the guide would pass." */
  differed: string[];
}
const NO_TALLY: Tally = { calls: 0, callsMatched: 0, cards: 0, cardsMatched: 0, differed: [] };
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Where each seat sits on screen, seen from seat 0 at the bottom. Seats go clockwise. */
const POS = ['bottom', 'left', 'top', 'right'] as const;

/**
 * The deal, shown at the start of each hand: starting on the dealer's left and going clockwise,
 * packets of 3 then 2 on the first time round, 2 then 3 on the second (the traditional pattern).
 */
const PACKETS = [3, 2, 3, 2, 2, 3, 2, 3];
const packetSeat = (dealer: Seat, i: number) => ((leftOf(dealer) + i) % 4) as Seat;
/** The deal is a little slower on Slow and quicker on Fast. */
const SPEED_FACTOR = { slow: 1.25, normal: 1, fast: 0.65 } as const;
/** The deck on the table: all 25 cards (the Benny included), each this many pixels above the last. */
const DECK_SIZE = 25;
const STACK_STEP = 0.35;
interface Pt { x: number; y: number }

export function Game({ initial, settings, onSave, onHome, onSettings, onNewGame, onEnd, onRestart, leaveLabel, coach, onGo, onRecord, panels }: Props) {
  const [s, setS] = useState<TableState>(initial);
  const [showLog, setShowLog] = useState(false);
  const [showLast, setShowLast] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showRules, setShowRules] = useState(false);
  // Back closes an open panel first, unless you're leaving the game from one (the game menu).
  const leaving = useRef(false);
  const anyPanel = showLog || showLast || showReview || showMenu || showRules;
  useEffect(() => {
    if (!panels) return;
    panels.current = () => {
      if (leaving.current || !anyPanel) return false;
      setShowLog(false);
      setShowLast(false);
      setShowReview(false);
      setShowMenu(false);
      setShowRules(false);
      return true;
    };
  });
  useEffect(() => () => {
    if (panels) panels.current = null;
  }, [panels]);
  const leave = (go: () => void) => () => {
    leaving.current = true;
    go();
  };
  const bots = useMemo(() => [0, 1, 2, 3].map((i) => makeBot(settings.difficulty, initial.seed * 10 + i)), [settings.difficulty, initial.seed]);
  const pace = PACE[settings.speed];
  const v = tableView(s, ME);
  const hint = useMemo(() => (coach ? coachHint(s, ME) : null), [coach, s]);
  const [hintsOn, setHintsOn] = useState(true);
  /** The card the coach suggests: to play, or to discard after picking up. */
  const suggestCard = hint?.card ?? (hint?.bid?.type === 'discard' ? hint.bid.card : null);
  /** After your move: what the guide would have done instead, if different. */
  const [note, setNote] = useState<string | null>(null);
  const [tally, setTally] = useState<Tally>(NO_TALLY);
  /** Compare your move with the hint: `you` says what you did, for the list at the end. */
  const compare = (key: string, you: string) => {
    if (!hint) return;
    // A blind shout after the Benny is turned up has no right answer, so it isn't marked or counted.
    if (s.stage === 'bidding' && s.bidding.phase === 'bennyCall') return setNote(null);
    const same = key === hintKey(hint);
    setNote(same ? null : `The guide would have said: ${hint.what}.`);
    const card = !!hint.card;
    setTally((t) => ({
      calls: t.calls + (card ? 0 : 1),
      callsMatched: t.callsMatched + (!card && same ? 1 : 0),
      cards: t.cards + (card ? 1 : 0),
      cardsMatched: t.cardsMatched + (card && same ? 1 : 0),
      differed: same ? t.differed : [...t.differed, `Hand ${s.handNumber}: you ${you}; the guide would ${lowerFirst(hint.what)}.`],
    }));
  };

  useEffect(() => onSave(s), [s, onSave]);

  // Your record: every game against the bots except guided practice (which has the coach on).
  const recording = !coach;
  useEffect(() => {
    if (!recording) return;
    if (s.stage === 'handEnd') noteHand(initial.seed, s);
    if (s.stage === 'gameOver') finishGame(initial.seed, s, settings.difficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.stage, s.handNumber]);

  // The deal, at the start of each hand. The D button slides from last hand's dealer to this
  // hand's; the deck is set down on the table in front of the dealer; packets of cards go from the
  // deck to each player in turn, the dealer's own landing on the table beside the deck; the dealer
  // picks theirs up; and the rest of the deck moves to the middle, where the top card is turned up.
  // The first deal you see plays in full; later ones are quicker. Nobody calls until it's done.
  // Tap the table to skip it. Left out when the device asks for reduced motion.
  const [dealtHand, setDealtHand] = useState(-1);
  const [counts, setCounts] = useState<number[] | null>(null);
  const shownADeal = useRef(false);
  const feltRef = useRef<HTMLDivElement>(null);
  const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const dealing = !reduceMotion && s.stage === 'bidding' && s.bidding.history.length === 0 && dealtHand !== s.handNumber;
  const skipDeal = () => {
    setDealtHand(s.handNumber);
    setCounts(null);
  };
  useEffect(() => {
    if (!dealing) return;
    const full = !shownADeal.current;
    shownADeal.current = true;
    const k = (full ? 1 : 0.6) * SPEED_FACTOR[settings.speed];
    const ms = (n: number) => Math.round(n * k);
    const layer = document.createElement('div');
    layer.className = 'deal-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    let live = true;
    const timers: number[] = [];
    const wait = (n: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, n)));
    const make = (cls: string, at: Pt) => {
      const e = document.createElement('div');
      e.className = cls;
      e.style.left = `${at.x}px`;
      e.style.top = `${at.y}px`;
      layer.appendChild(e);
      return e;
    };
    const move = (e: HTMLElement, from: Pt, to: Pt, n: number, extra: [Keyframe, Keyframe] = [{}, {}]) =>
      e.animate(
        [
          { transform: 'translate(-50%, -50%) translate(0, 0)', ...extra[0] },
          { transform: `translate(-50%, -50%) translate(${to.x - from.x}px, ${to.y - from.y}px)`, ...extra[1] },
        ],
        { duration: n, easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'forwards' },
      ).finished.catch(() => undefined);
    const fade = (e: HTMLElement, n: number, show: boolean) =>
      e.animate([{ opacity: show ? 0 : 1 }, { opacity: show ? 1 : 0 }], { duration: n, fill: 'forwards' }).finished.catch(() => undefined);

    const centreOf = (e: Element | null | undefined): Pt => {
      const r = e?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    };
    const felt = feltRef.current;
    const seatAt = (seat: Seat): Pt => (seat === ME ? centreOf(handRef.current) : centreOf(felt?.querySelector(`.seat-${POS[seat]}`)));
    const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const D = s.dealer;
    const previous = ((D + 3) % 4) as Seat; // the deal passes left, so last hand's dealer sat on the right
    const mid = centreOf(felt?.querySelector('.centre'));
    const dealerAt = seatAt(D);
    const deckAt = lerp(dealerAt, mid, D === ME ? 0.55 : 0.42);
    const len = Math.hypot(mid.x - dealerAt.x, mid.y - dealerAt.y) || 1;
    const ownAt = { x: deckAt.x - ((mid.y - dealerAt.y) / len) * 44, y: deckAt.y + ((mid.x - dealerAt.x) / len) * 44 };
    const buttonAt = (seat: Seat): Pt => {
      const p = lerp(seatAt(seat), mid, 0.25);
      return { x: p.x, y: p.y - 26 };
    };

    setCounts([0, 0, 0, 0]);
    void (async () => {
      // The dealer button: slides from last hand's dealer (on the first hand it just appears).
      const button = make('deal-button', buttonAt(s.handNumber > 1 ? previous : D));
      button.textContent = 'D';
      await fade(button, ms(350), true);
      if (s.handNumber > 1) await move(button, buttonAt(previous), buttonAt(D), ms(900), [{ opacity: 1 }, { opacity: 1 }]);
      if (!live) return;
      // The deck, set down in front of the dealer, and who's dealing. It's a real stack of all 25
      // cards, each a fraction of a pixel above the last, so it looks as thick as a deck.
      const deck = make('deal-stack card-table', deckAt);
      const layers = Array.from({ length: DECK_SIZE }, () => {
        const e = document.createElement('div');
        e.className = 'card card-table card-back';
        deck.appendChild(e);
        return e;
      });
      const lift = (e: HTMLElement, j: number) => {
        e.style.zIndex = String(j);
        e.style.transform = `translate(${-j * STACK_STEP}px, ${-j * STACK_STEP}px)`;
      };
      layers.forEach(lift);
      const tag = make('deal-tag', { x: mid.x, y: mid.y + 54 });
      tag.textContent = D === ME ? 'You deal' : `${seatName(v, D)} deals`;
      const own = make('deal-own', ownAt);
      void fade(tag, ms(400), true);
      await fade(deck, ms(400), true);
      await wait(ms(250));
      if (!live) return;

      // A riffle shuffle: the deck is split into two halves, which spring back together a card at
      // a time from each side.
      const box = deck.getBoundingClientRect();
      const half = Math.ceil(DECK_SIZE / 2);
      const spread = box.width * 0.62;
      // The halves part along the dealer's own left and right (across the line to the middle), so
      // they never cover the dealer's seat.
      const across = { x: -(mid.y - dealerAt.y) / len, y: (mid.x - dealerAt.x) / len };
      const split = (i: number): Keyframe => {
        const d = i < half ? -spread : spread;
        return { translate: `${across.x * d}px ${across.y * d}px`, rotate: i < half ? '-7deg' : '7deg' };
      };
      layers.forEach((e, i) => e.animate([{ translate: '0 0', rotate: '0deg' }, split(i)], { duration: ms(280), easing: 'ease-out', fill: 'forwards' }));
      await wait(ms(330));
      if (!live) return;
      const order: HTMLDivElement[] = []; // bottom to top, once shuffled
      for (let i = 0; i < half; i++) {
        order.push(layers[i]!);
        if (half + i < DECK_SIZE) order.push(layers[half + i]!);
      }
      order.forEach((e, j) => {
        lift(e, j);
        e.animate([split(layers.indexOf(e)), { translate: '0 0', rotate: '0deg' }], { duration: ms(150), delay: ms(24) * j, easing: 'ease-in', fill: 'forwards' });
      });
      await wait(ms(24) * DECK_SIZE + ms(380));
      if (!live) return;

      // Each card is taken off the top of the deck, shrinking as it goes to its player.
      const probe = make('card card-small card-back', deckAt);
      const small = probe.getBoundingClientRect();
      probe.remove();
      const dealOne = (to: Pt) => {
        const j = order.length - 1;
        const top = order.pop();
        if (!top) return Promise.resolve();
        top.remove();
        const from = { x: deckAt.x - j * STACK_STEP, y: deckAt.y - j * STACK_STEP };
        const card = make('card card-table card-back deal-card', from);
        return move(card, from, to, ms(520), [
          { rotate: '0deg', width: `${box.width}px`, height: `${box.height}px` },
          { rotate: '3deg', width: `${small.width}px`, height: `${small.height}px`, borderRadius: '3px', borderWidth: '1px' },
        ]).then(() => card.remove());
      };

      // Packets of 3 then 2, then 2 then 3, starting on the dealer's left.
      for (let i = 0; i < PACKETS.length && live; i++) {
        const seat = packetSeat(D, i);
        const to = seat === D ? ownAt : seatAt(seat);
        for (let c = 0; c < PACKETS[i]!; c++) {
          timers.push(window.setTimeout(() => {
            if (!live) return;
            void dealOne(to).then(() => {
              if (!live) return;
              if (seat === D) own.appendChild(Object.assign(document.createElement('div'), { className: 'card card-small card-back' }));
              else setCounts((n) => n && n.map((x, j) => (j === seat ? x + 1 : x)));
            });
          }, ms(90) * c));
        }
        await wait(ms(560));
      }
      await wait(ms(620));
      if (!live) return;
      // The dealer picks up their cards; the rest of the deck goes to the middle.
      await move(own, ownAt, dealerAt, ms(550), [{ opacity: 1 }, { opacity: 0.3 }]);
      if (!live) return;
      own.remove();
      setCounts((n) => n && n.map((x, j) => (j === D ? 5 : x)));
      void fade(tag, ms(300), false);
      await move(deck, deckAt, mid, ms(600), [{ opacity: 1 }, { opacity: 1 }]);
      void fade(button, ms(250), false);
      await wait(ms(150));
      if (live) skipDeal();
    })();
    return () => {
      live = false;
      timers.forEach(clearTimeout);
      layer.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealing, s.handNumber]);

  // When your hand changes order (it's re-sorted once trumps are made), slide each card from
  // where it was to its new place, so you can see where everything went.
  const handRef = useRef<HTMLDivElement>(null);
  const lastPos = useRef(new Map<string, number>());
  const handOrder = v.hand.map(cardId).join(',');
  useLayoutEffect(() => {
    const el = handRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const now = new Map<string, number>();
    el.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
      const id = card.dataset.card!;
      const x = card.offsetLeft; // layout position, unaffected by a slide already running
      now.set(id, x);
      const was = lastPos.current.get(id);
      if (!reduce && was !== undefined && Math.abs(was - x) > 1) {
        card.animate([{ transform: `translateX(${was - x}px)` }, { transform: 'translateX(0)' }], { duration: 700, easing: 'ease-in-out' });
      }
    });
    lastPos.current = now;
  }, [handOrder]);

  // Bots move, and finished tricks clear, after a short pause.
  useEffect(() => {
    if (s.stage === 'trickEnd') {
      const t = setTimeout(() => setS(clearTrick(s)), pace.trick);
      return () => clearTimeout(t);
    }
    const turn = turnOf(s);
    if (dealing) return;
    if (turn !== null && turn !== ME) {
      const t = setTimeout(() => setS(botMove(s, bots[turn]!)), pace.bot);
      return () => clearTimeout(t);
    }
  }, [s, bots, pace, dealing]);

  // Your last card plays itself on the fifth trick: there's no choice to make (Alex, 21 Dec 2026).
  // It isn't counted as a decision for the coach's tally.
  const lastCard = s.stage === 'playing' && turnOf(s) === ME && !dealing && v.hand.length === 1 ? v.hand[0]! : null;
  useEffect(() => {
    if (!lastCard) return;
    const t = setTimeout(() => setS(applyCard(s, lastCard)), pace.bot);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastCard && cardId(lastCard), s, pace]);

  const bid = (a: BidAction) => {
    if (recording) noteDecision(initial.seed, s, a);
    compare(actionKey(a), a.type === 'discard' ? `discarded the ${cardLabel(a.card)}` : `said “${sayBid(s.bidding, ME, a)}”`);
    setS(applyBid(s, a));
  };
  const isLegal = (c: Card) => v.legalCards.some((x) => sameCard(x, c));
  const discarding = v.bidPhase === 'discard' && v.turn === ME;

  const onCard = (c: Card) => {
    if (discarding) bid({ type: 'discard', card: c });
    else if (isLegal(c)) {
      compare(cardId(c), `played the ${cardLabel(c)}`);
      setS(applyCard(s, c));
    }
  };

  return (
    <div className="game">
      <TopBar v={v} onMenu={() => setShowMenu(true)} onLog={() => setShowLog(true)} onLast={() => setShowLast(true)} />

      <div className="felt" ref={feltRef}>
        {[1, 2, 3].map((seat) => (
          <SeatPanel key={seat} v={v} seat={seat as Seat} cards={counts?.[seat]} />
        ))}
        <Centre
          v={v}
          dealing={dealing}
          onTap={() => (dealing ? skipDeal() : s.stage === 'trickEnd' && setS(clearTrick(s)))}
        />
      </div>

      <div className={`me-row ${v.dealer === ME ? 'seat-dealer' : ''}`}>
        <SeatBadges v={v} seat={ME} />
        {!dealing && <Status v={v} discarding={discarding} />}
      </div>
      {dealing ? (
        <p className="sr-only" role="status">{v.dealer === ME ? 'You deal.' : `${seatName(v, v.dealer)} deals.`}</p>
      ) : (
        <Announcer v={v} discarding={discarding} />
      )}

      {coach && !dealing && (hint || note) && <CoachStrip hint={hint} note={note} on={hintsOn} onToggle={() => setHintsOn((x) => !x)} />}

      <div ref={handRef} className={`hand ${v.hand.length > 5 ? 'hand-six' : ''}`}>
        {v.handHidden || dealing
          ? Array.from({ length: counts ? counts[ME]! : 5 }, (_, i) => <CardView key={i} faceDown size="hand" />)
          : v.hand.map((c) => {
              const playable = discarding || isLegal(c);
              const waiting = v.stage === 'playing' && v.turn === ME;
              return (
                <CardView
                  key={cardId(c)}
                  card={c}
                  size="hand"
                  playable={playable}
                  dimmed={waiting && !playable}
                  highlight={hintsOn && !!suggestCard && cardId(suggestCard) === cardId(c)}
                  onClick={() => onCard(c)}
                />
              );
            })}
      </div>

      {!dealing && <BidControls v={v} onBid={bid} suggest={hintsOn && hint?.bid ? actionKey(hint.bid) : null} />}

      {v.stage === 'handEnd' && v.summary && !showReview && <HandEnd v={v} onNext={() => setS(nextHand(s))} onReview={() => setShowReview(true)} />}
      {v.stage === 'handEnd' && showReview && <HandReview table={s} me={ME} onClose={() => setShowReview(false)} />}
      {v.stage === 'gameOver' &&
        (coach && onGo ? (
          <PracticeOver v={v} tally={tally} onAgain={onNewGame} onLearn={leave(onHome)} onGo={onGo} />
        ) : (
          <GameOver v={v} gameId={initial.seed} onAgain={onNewGame} onHome={onSettings ?? onHome} onRecord={onRecord && leave(onRecord)} />
        ))}
      {showMenu && (
        <GameMenu
          onClose={() => setShowMenu(false)}
          onRestart={() => {
            setShowMenu(false);
            (onRestart ?? onNewGame)();
          }}
          onEnd={onEnd && leave(onEnd)}
          onLeave={leave(onHome)}
          leaveLabel={leaveLabel ?? 'Back to the front page'}
          onRules={() => {
            setShowMenu(false);
            setShowRules(true);
          }}
        />
      )}
      {showRules && (
        <div className="page-over" role="dialog" aria-modal="true" aria-label="How to play">
          <Rules onBack={() => setShowRules(false)} backLabel="Back to the game" />
        </div>
      )}
      {showLog && <LogSheet v={v} onClose={() => setShowLog(false)} />}
      {showLast && <LastTrick v={v} onClose={() => setShowLast(false)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------

const seatName = (v: TableView, seat: Seat | null) => (seat === null ? '' : v.seats[seat]!.name);

function TopBar({ v, onMenu, onLog, onLast }: { v: TableView; onMenu: () => void; onLog: () => void; onLast: () => void }) {
  return (
    <header className="topbar">
      <button type="button" className="btn btn-ghost" onClick={onMenu} aria-label="Game menu">
        ☰
      </button>
      <div className="scores" aria-label="Score">
        <div className="score us">
          <span className="score-label">Us</span>
          <span className="score-num">{v.score[0]}</span>
        </div>
        <div className="score-target">to {v.target}</div>
        <div className="score them">
          <span className="score-label">Them</span>
          <span className="score-num">{v.score[1]}</span>
        </div>
        <TrumpBox v={v} onLog={onLog} />
      </div>
      <div className="topbar-actions">
        <button type="button" className="btn btn-ghost" onClick={onLast} disabled={!v.lastTrick}>
          Last trick
        </button>
        <button type="button" className="btn btn-ghost" onClick={onLog}>
          Calls
        </button>
      </div>
    </header>
  );
}

function SeatBadges({ v, seat }: { v: TableView; seat: Seat }) {
  const info = v.seats[seat]!;
  return (
    <span className="badges">
      {info.isDealer && <span className="chip chip-dealer">Dealer</span>}
      {info.isMaker && <span className="chip chip-maker">{v.upcard.kind === 'benny' ? 'Blind shout' : seat === ME ? 'You called' : 'Called'}</span>}
      {info.alone && <span className="chip chip-alone">Alone</span>}
      {info.sittingOut && <span className="chip chip-out">Sitting out</span>}
    </span>
  );
}

function SeatPanel({ v, seat, cards }: { v: TableView; seat: Seat; cards?: number }) {
  const info = v.seats[seat]!;
  const active = v.turn === seat && cards === undefined; // nobody's turn while the cards are dealt
  return (
    <div className={`seat seat-${POS[seat]} ${active ? 'seat-active' : ''} ${info.sittingOut ? 'seat-out' : ''} ${info.isDealer ? 'seat-dealer' : ''}`}>
      <div className="seat-name">
        {info.name}
        <SeatBadges v={v} seat={seat} />
      </div>
      <div className="seat-cards" aria-label={`${info.cards} cards`}>
        {Array.from({ length: cards ?? info.cards }, (_, i) => (
          <CardView key={i} faceDown size="small" />
        ))}
      </div>
      {info.said && v.stage === 'bidding' && <div className="bubble">{info.said}</div>}
    </div>
  );
}

/** The trump suit, in the top bar beside the score, so it never looks attached to a seat. Tap for the calls. */
function TrumpBox({ v, onLog }: { v: TableView; onLog: () => void }) {
  const label = v.trump
    ? `${SUIT_NAME[v.trump]} are trumps, ${v.upcard.kind === 'benny' ? 'blind shout by' : 'called by'} ${seatName(v, v.maker)}. Show the calls.`
    : 'Trumps not made yet. Show the calls.';
  return (
    <button type="button" className={`score trump-box ${v.trump ? '' : 'trump-box-empty'}`} onClick={onLog} aria-label={label}>
      <span className="score-label">Trumps</span>
      <span className={`trump-box-sym ${v.trump ? `suit-${v.trump}` : ''}`}>{v.trump ? SUIT_SYMBOL[v.trump] : '–'}</span>
    </button>
  );
}

function Centre({ v, dealing, onTap }: { v: TableView; dealing: boolean; onTap: () => void }) {
  const playing = v.stage === 'playing' || v.stage === 'trickEnd';
  const over = v.stage === 'handEnd' || v.stage === 'gameOver';
  return (
    <div className="centre" onClick={onTap}>
      {over ? null : playing ? (
        <div className="trick">
          {v.trick.map((p) => (
            <div key={p.seat} className={`trick-card at-${POS[p.seat]} ${v.trickWinner === p.seat ? 'trick-winner' : ''}`}>
              <CardView card={p.card} size="table" />
            </div>
          ))}
          {v.stage === 'playing' && v.trick.length === 0 && v.turn !== null && <div className="trick-hint">{v.turn === ME ? 'Your lead' : `${seatName(v, v.turn)} to lead`}</div>}
          {v.trickWinner !== null && <div className="trick-hint trick-won">{v.trickWinner === ME ? 'You win the trick' : `${seatName(v, v.trickWinner)} wins the trick`}</div>}
          <div className="tricks-count">
            Tricks: Us {v.tricksWon[0]} · Them {v.tricksWon[1]}
          </div>
        </div>
      ) : (
        <div className="kitty">
          {!dealing && v.upcardState === 'up' && <div className="upcard-turn"><CardView card={v.upcard} size="table" /></div>}
          {v.upcardState === 'turnedDown' && (
            <div className="turned-down">
              <CardView card={v.upcard} size="table" dimmed />
              <span>turned down</span>
            </div>
          )}
          {v.upcardState === 'pickedUp' && <div className="kitty-note">{seatName(v, v.dealer)} picked it up</div>}
        </div>
      )}
    </div>
  );
}

function Status({ v, discarding }: { v: TableView; discarding: boolean }) {
  return <div className="status">{statusText(v, discarding)}</div>;
}

/**
 * For screen readers: says what just happened (each call, each card played, who won the trick)
 * and when it's your turn. Sighted players see all this on the table, so it's hidden from view.
 */
function Announcer({ v, discarding }: { v: TableView; discarding: boolean }) {
  const parts: string[] = [];
  if (v.stage === 'bidding') {
    const last = v.log[v.log.length - 1];
    if (!last) parts.push(`Hand ${v.handNumber}. ${seatName(v, v.dealer)} dealt. The ${spokenCard(v.upcard)} is turned up.`);
    else parts.push(`${last.replace(': ', ' said: ')}.`);
  } else if (v.stage === 'playing' || v.stage === 'trickEnd') {
    const p = v.trick[v.trick.length - 1];
    if (p) parts.push(`${seatName(v, p.seat)} played the ${spokenCard(p.card)}.`);
    if (v.stage === 'trickEnd' && v.trickWinner !== null) {
      parts.push(`${seatName(v, v.trickWinner)} won the trick. Tricks: us ${v.tricksWon[0]}, them ${v.tricksWon[1]}.`);
    }
  }
  if (v.turn === ME && (v.stage === 'bidding' || v.stage === 'playing')) parts.push(statusText(v, discarding));
  return (
    <p className="sr-only" aria-live="polite">
      {parts.join(' ')}
    </p>
  );
}

function statusText(v: TableView, discarding: boolean): string {
  let text = '';
  if (discarding) text = 'Tap a card to discard it face down.';
  else if (v.stage === 'bidding') {
    if (v.turn === ME) {
      if (v.bidPhase === 'bennyCall') text = 'The Benny is turned up: name trumps without looking at your cards.';
      else if (v.bidPhase === 'round1') text = `Round one: ${v.upcard.kind === 'suited' ? SUIT_NAME[v.upcard.suit] : ''} turned up.`;
      else if (v.bidPhase === 'round2') text = 'Round two: name a suit, or pass.';
      else if (v.bidPhase === 'afterCall') text = v.upcard.kind === 'benny' ? 'You have seen your cards. Go alone?' : 'Trump is made. Go alone?';
    } else if (v.turn !== null) text = `${seatName(v, v.turn)} is deciding…`;
  } else if (v.stage === 'playing') {
    if (v.seats[ME]!.sittingOut) text = 'You are sitting out this hand.';
    else text = v.turn === ME ? 'Your turn: tap a card to play it.' : `${seatName(v, v.turn)} is playing…`;
  }
  return text;
}

function BidControls({ v, onBid, suggest }: { v: TableView; onBid: (a: BidAction) => void; suggest: string | null }) {
  const mark = (a: BidAction | undefined) => (a && suggest === actionKey(a) ? ' tut-suggest-btn' : '');
  const [alone, setAlone] = useState(false);
  useEffect(() => setAlone(false), [v.bidPhase, v.handNumber]);
  if (v.stage !== 'bidding' || v.turn !== ME || v.bidPhase === 'discard') return <div className="controls" />;

  const has = (pred: (a: BidAction) => boolean) => v.legalBids.find(pred);
  const pass = has((a) => a.type === 'pass');

  if (v.bidPhase === 'round1') {
    const up = has((a) => a.type === 'orderUp' && !a.alone);
    const upAlone = has((a) => a.type === 'orderUp' && a.alone);
    const isDealer = v.dealer === ME;
    const upAndDown = !up && !!upAlone; // the dealer's partner: ordering up is always alone
    return (
      <div className="controls">
        {upAndDown && (
          <p className="controls-note">
            As the dealer&apos;s partner, you can only order it up by going alone: that&apos;s &ldquo;Up and Down&rdquo;. The dealer then chooses which of you plays.
          </p>
        )}
        {pass && <button type="button" className={`btn${mark(pass)}`} onClick={() => onBid(pass)}>Pass</button>}
        {up && <button type="button" className={`btn btn-primary${mark(up)}`} onClick={() => onBid(up)}>{isDealer ? 'Pick it up' : 'Order it up'}</button>}
        {upAlone && (
          <button type="button" className={`btn btn-alone${mark(upAlone)}`} onClick={() => onBid(upAlone)}>
            {upAndDown ? 'Up and Down (alone)' : isDealer ? 'Pick up, alone' : 'Order up, alone'}
          </button>
        )}
      </div>
    );
  }

  if (v.bidPhase === 'round2' || v.bidPhase === 'bennyCall') {
    const suits = SUITS.filter((x) => v.bidPhase === 'bennyCall' || x !== v.bannedSuit);
    return (
      <div className="controls controls-suits">
        <div className="suit-buttons">
          {suits.map((suit: Suit) => (
            <button key={suit} type="button" className={`btn suit-btn suit-${suit} ${alone ? 'suit-btn-alone' : ''}${suggest?.startsWith(`name-${suit}`) ? ' tut-suggest-btn' : ''}`} onClick={() => onBid({ type: 'name', suit, alone })} aria-label={`Name ${SUIT_NAME[suit]}${alone ? ', alone' : ''}`}>
              <span className="suit-btn-sym">{SUIT_SYMBOL[suit]}</span>
              <span className="suit-btn-name">{SUIT_NAME[suit]}{alone ? ', alone' : ''}</span>
            </button>
          ))}
        </div>
        {v.bidPhase === 'bennyCall' ? (
          <div className="controls-hint">You can decide whether to go alone once you&apos;ve picked up your cards.</div>
        ) : (
          <>
            <div className="controls-hint">{alone ? 'Now tap a suit to call it and go alone.' : 'To go alone, tick "Go alone" first, then tap a suit.'}</div>
            <div className="controls-row">
              <label className="check">
                <input type="checkbox" checked={alone} onChange={(e) => setAlone(e.target.checked)} />
                Go alone
              </label>
              {pass && <button type="button" className={`btn${mark(pass)}`} onClick={() => onBid(pass)}>Pass</button>}
            </div>
          </>
        )}
      </div>
    );
  }

  if (v.bidPhase === 'afterCall') {
    const go = has((a) => a.type === 'goAlone');
    return (
      <div className="controls">
        {pass && <button type="button" className={`btn${mark(pass)}`} onClick={() => onBid(pass)}>{go ? 'No' : 'OK'}</button>}
        {go && <button type="button" className={`btn btn-alone${mark(go)}`} onClick={() => onBid(go)}>{v.goAloneLabel}</button>}
      </div>
    );
  }
  return <div className="controls" />;
}

function CoachStrip({ hint, note, on, onToggle }: { hint: Hint | null; note: string | null; on: boolean; onToggle: () => void }) {
  return (
    <section className="coach coach-live" aria-live="polite">
      <img className="coach-logo" src="/logo.svg" alt="" width={30} height={30} />
      <div className="coach-body">
        {note && (
          <p className="coach-note">
            <SuitText text={note} />
          </p>
        )}
        {hint && on && (
          <>
            <p>
              <strong>
                <SuitText text={`${hint.what}.`} />
              </strong>{' '}
              <SuitText text={hint.why[0] ?? ''} />
            </p>
            {hint.why.length > 1 && (
              <details className="coach-more">
                <summary>Why?</summary>
                {hint.why.slice(1).map((w) => (
                  <p key={w}>
                    <SuitText text={w} />
                  </p>
                ))}
              </details>
            )}
          </>
        )}
        {hint && (
          <button type="button" className="coach-toggle" onClick={onToggle}>
            {on ? 'Hide hints' : 'Show the hint'}
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Overlays

function Sheet({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <img className="sheet-logo" src="/logo.svg" alt="" width={44} height={44} />
        </div>
        {children}
        {onClose && (
          <button type="button" className="btn sheet-close" onClick={onClose}>
            Close
          </button>
        )}
      </div>
    </div>
  );
}

const OUTCOME_HEADLINE = {
  made: 'Made it',
  march: 'March!',
  lonerMade: 'Loner made it',
  lonerMarch: 'Loner march!',
  euchre: 'Euchred!',
  loneDefenderEuchre: 'Euchred by a lone defender!',
} as const;

function HandEnd({ v, onNext, onReview }: { v: TableView; onNext: () => void; onReview: () => void }) {
  const sum = v.summary!;
  let title = 'Thrown in';
  let lines: string[] = ['Everyone passed twice. No score this hand, and the deal passes left.'];
  if (!sum.thrownIn && sum.contract && sum.result) {
    const c = sum.contract;
    const r = sum.result;
    title = OUTCOME_HEADLINE[r.outcome];
    const caller = seatName(v, c.maker);
    // Name the players, not "the makers" or "their team": "You and Partner", "West and East".
    const team = (t: number) => (t === 0 ? `${seatName(v, 0 as Seat)} and ${seatName(v, 2 as Seat)}` : `${seatName(v, 1 as Seat)} and ${seatName(v, 3 as Seat)}`);
    const makers = c.makerLoner !== null ? seatName(v, c.makerLoner) : team(c.maker % 2);
    lines = [
      `${v.upcard.kind === 'benny' ? 'The Benny was turned up, so ' : ''}${caller} called ${SUIT_NAME[c.trump]} ${SUIT_SYMBOL[c.trump]}${v.upcard.kind === 'benny' ? ' blind' : ''}${c.makerLoner !== null ? ' and went alone' : ''}.`,
      ...(c.loneDefender !== null ? [`${seatName(v, c.loneDefender)} defended alone.`] : []),
      `${makers} took ${sum.makerTricks} of 5 tricks${r.outcome === 'euchre' || r.outcome === 'loneDefenderEuchre' ? ': euchred' : ''}.`,
      `${team(r.team)} score ${r.points} point${r.points === 1 ? '' : 's'}.`,
    ];
  }
  const good = sum.result ? sum.result.team === 0 : null;
  return (
    <Sheet title={title}>
      <div className={`result ${good === true ? 'result-good' : good === false ? 'result-bad' : ''}`}>
        {lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </div>
      <p className="score-line">
        Score: Us <strong>{sum.scoreAfter[0]}</strong> · Them <strong>{sum.scoreAfter[1]}</strong> (to {v.target})
      </p>
      <button type="button" className="btn btn-primary" onClick={onNext} autoFocus>
        {v.winner !== null ? 'See the result' : 'Next hand'}
      </button>
      <button type="button" className="btn sheet-close" onClick={onReview}>
        Review this hand
      </button>
    </Sheet>
  );
}

function GameOver({ v, gameId, onAgain, onHome, onRecord }: { v: TableView; gameId: number; onAgain: () => void; onHome: () => void; onRecord?: () => void }) {
  const won = v.winner === 0;
  // Read once, as the game ends (it's still being saved to your record at this moment).
  const [calls] = useState(() => gameCalls(gameId));
  return (
    <Sheet title={won ? 'You win!' : 'They win'}>
      <p className="final-score">
        Us <strong>{v.score[0]}</strong> · Them <strong>{v.score[1]}</strong>
      </p>
      <p>{won ? 'You and your partner reached ' : 'The other team reached '}{v.target} first.</p>
      {calls && (
        <p className="game-over-calls">
          {calls.differed === 0
            ? `Your calls this game: all ${calls.checked} matched the League bot's.`
            : `Your calls this game: ${calls.checked - calls.differed} of ${calls.checked} matched the League bot's.`}
        </p>
      )}
      <div className="sheet-buttons">
        <button type="button" className="btn btn-primary" onClick={onAgain} autoFocus>
          Play again
        </button>
        {onRecord && (
          <button type="button" className="btn" onClick={onRecord}>
            See your record
          </button>
        )}
        <button type="button" className="btn" onClick={onHome}>
          Change settings
        </button>
      </div>
    </Sheet>
  );
}

const PRACTICE_NEXT = [
  { title: 'Play against the bots', blurb: 'A full game from the front page: pick Beginner, Regular or League bots, and the length.', route: '' },
  { title: 'Would you call?', blurb: 'Real hands: order it up, name a suit, or pass?', route: 'quiz/bidding-beginner' },
  { title: 'The strategy guide', blurb: 'The rules of thumb behind every hint, with the evidence.', route: 'guide' },
];

/** The end of a guided practice game: how you played next to the guide, and where to go next. */
function PracticeOver({ v, tally, onAgain, onLearn, onGo }: { v: TableView; tally: Tally; onAgain: () => void; onLearn: () => void; onGo: (route: string) => void }) {
  const won = v.winner === 0;
  const total = tally.calls + tally.cards;
  const matched = tally.callsMatched + tally.cardsMatched;
  const share = total ? matched / total : 0;
  const verdict =
    share >= 0.85 ? "You're playing the way the guide does. Try a full game against Regular bots next."
    : share >= 0.6 ? 'A good game. Have a look at the moves where you went another way.'
    : 'Have a look at the moves where you went another way: each hint explains the rule behind it.';
  return (
    <Sheet title={won ? 'You win!' : 'They win'}>
      <p className="final-score">
        Us <strong>{v.score[0]}</strong> · Them <strong>{v.score[1]}</strong>
      </p>
      <p>{won ? 'You and your partner reached ' : 'The other team reached '}{v.target} first.</p>
      {total > 0 && (
        <div className="practice-tally">
          <p className="practice-tally-big">
            You made the guide&apos;s move <strong>{matched}</strong> times out of <strong>{total}</strong>
          </p>
          <p className="practice-tally-split">
            Calls {tally.callsMatched} of {tally.calls} · Cards {tally.cardsMatched} of {tally.cards}
          </p>
          <p>{verdict}</p>
          {tally.differed.length > 0 && (
            <details className="practice-differed">
              <summary>Where you went another way ({tally.differed.length})</summary>
              <ul>
                {tally.differed.map((d, i) => (
                  <li key={i}>
                    <SuitText text={d} />
                  </li>
                ))}
              </ul>
              <p className="practice-differed-note">Going another way isn&apos;t always wrong: some calls are close, and the guide plays the odds.</p>
            </details>
          )}
        </div>
      )}
      <p className="coach-end-title">Where next?</p>
      <div className="next-list next-list-one">
        <button type="button" className="next-item next-item-main" onClick={onAgain} autoFocus>
          <span className="next-item-title">Play another practice game</span>
          <span className="next-item-blurb">New cards, the same Beginner bots, and the coach&apos;s hint on every turn.</span>
        </button>
        {PRACTICE_NEXT.map((n) => (
          <button key={n.title} type="button" className="next-item" onClick={() => onGo(n.route)}>
            <span className="next-item-title">{n.title}</span>
            <span className="next-item-blurb">{n.blurb}</span>
          </button>
        ))}
      </div>
      <div className="next-links">
        <button type="button" className="btn-link" onClick={onLearn}>
          Back to Learn &amp; improve
        </button>
      </div>
    </Sheet>
  );
}

function LogSheet({ v, onClose }: { v: TableView; onClose: () => void }) {
  return (
    <Sheet title={`Calls this hand (hand ${v.handNumber})`} onClose={onClose}>
      <p className="hint">
        Dealer: {seatName(v, v.dealer)}. Turned up: {v.upcard.kind === 'benny' ? 'the Benny' : `${v.upcard.rank}${SUIT_SYMBOL[v.upcard.suit]}`}.
        {v.myDiscard && ` You discarded ${v.myDiscard.kind === 'benny' ? 'the Benny' : `${v.myDiscard.rank}${SUIT_SYMBOL[v.myDiscard.suit]}`}.`}
      </p>
      {v.log.length === 0 ? <p>No calls yet.</p> : (
        <ol className="log">
          {v.log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
      )}
    </Sheet>
  );
}

function LastTrick({ v, onClose }: { v: TableView; onClose: () => void }) {
  const t = v.lastTrick;
  return (
    <Sheet title="Last trick" onClose={onClose}>
      {t ? (
        <>
          <div className="last-trick">
            {t.plays.map((p) => (
              <div key={p.seat} className={`last-play ${t.winner === p.seat ? 'trick-winner' : ''}`}>
                <CardView card={p.card} size="table" />
                <span>{seatName(v, p.seat)}</span>
              </div>
            ))}
          </div>
          <p>{t.winner === ME ? 'You won it.' : `${seatName(v, t.winner)} won it.`}</p>
        </>
      ) : (
        <p>No tricks played yet this hand.</p>
      )}
    </Sheet>
  );
}

/** The ☰ menu: carry on, start again, end the game, or leave it for later. */
function GameMenu({ onClose, onRestart, onEnd, onLeave, leaveLabel, onRules }: {
  onClose: () => void;
  onRestart: () => void;
  onEnd?: () => void;
  onLeave: () => void;
  leaveLabel: string;
  onRules?: () => void;
}) {
  const [confirm, setConfirm] = useState<'restart' | 'end' | null>(null);
  if (confirm) {
    return (
      <Sheet title={confirm === 'restart' ? 'Start again?' : 'End this game?'}>
        <p>{confirm === 'restart' ? 'A new game from 0–0 with the same settings. This game will be lost.' : "The game stops here and won't be kept to resume."}</p>
        <div className="sheet-buttons">
          <button type="button" className="btn btn-danger" onClick={confirm === 'restart' ? onRestart : onEnd} autoFocus>
            {confirm === 'restart' ? 'Yes, start again' : 'Yes, end the game'}
          </button>
          <button type="button" className="btn" onClick={() => setConfirm(null)}>
            No, go back
          </button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet title="Game menu">
      <div className="sheet-buttons">
        <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
          Continue playing
        </button>
        {onRules && (
          <button type="button" className="btn" onClick={onRules}>
            How to play: our rules
          </button>
        )}
        <button type="button" className="btn" onClick={() => setConfirm('restart')}>
          Restart
        </button>
        {onEnd && (
          <button type="button" className="btn" onClick={() => setConfirm('end')}>
            End game
          </button>
        )}
        <button type="button" className="btn" onClick={onLeave}>
          {leaveLabel}
        </button>
      </div>
      {onEnd && <p className="hint menu-note">Back to the front page keeps this game: you can resume it from there.</p>}
    </Sheet>
  );
}
