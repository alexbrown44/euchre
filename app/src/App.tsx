import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home } from './ui/Home.tsx';
import { NewGame } from './ui/NewGame.tsx';
import { Game } from './ui/Game.tsx';
import { Rules } from './ui/Rules.tsx';
import { About } from './ui/About.tsx';
import { Learn } from './learn/Learn.tsx';
import { Guide } from './learn/Guide.tsx';
import { RulesQuiz } from './learn/RulesQuiz.tsx';
import { BiddingQuiz } from './learn/BiddingQuiz.tsx';
import { PlayQuiz } from './learn/PlayQuiz.tsx';
import { WeakSpots } from './learn/WeakSpots.tsx';
import { CoachedHand } from './learn/CoachedHand.tsx';
import { FIRST_HAND } from './learn/firstHand.ts';
import { FIRST_LONER } from './learn/firstLoner.ts';
import { SECOND_LONER } from './learn/secondLoner.ts';
import { DEFENDING_ALONE } from './learn/defendingAlone.ts';
import { DEFENDING_TOGETHER } from './learn/defendingTogether.ts';
import { WhyEuchre } from './learn/WhyEuchre.tsx';
import { GoingAlone } from './learn/GoingAlone.tsx';
import { newGame, type TableState } from './game/table.ts';
import { SEAT_NAMES } from './config.ts';
import { loadSettings, saveSettings, type Settings } from './settings.ts';
import { countPage } from './analytics.ts';
import { Record } from './ui/Record.tsx';
import { SiteNav } from './ui/SiteNav.tsx';
import { NAV_SCREENS } from './ui/siteNav.ts';

const GAME_KEY = 'euchre.solo-game.v1';
/** The guided practice game is a short one. */
const PRACTICE_TARGET = 5;

interface Saved {
  state: TableState;
  settings: Settings;
}

function loadGame(): Saved | null {
  try {
    const raw = localStorage.getItem(GAME_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    return saved.state.stage === 'gameOver' ? null : saved;
  } catch {
    return null;
  }
}

function storeGame(saved: Saved | null): void {
  try {
    if (saved && saved.state.stage !== 'gameOver') localStorage.setItem(GAME_KEY, JSON.stringify(saved));
    else localStorage.removeItem(GAME_KEY);
  } catch {
    // Storage can be blocked; the game then isn't kept between visits.
  }
}

/** Pages that show a game: Back first closes any panel open in it (see Game's `panels`). */
const GAME_ROUTES = new Set(['play', 'practice', 'review-game']);

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [resumable, setResumable] = useState<Saved | null>(loadGame);
  // Every page has its own address (#play for the game, #rules, #learn, #guide/<section>,
  // #quiz/<name>), so the phone's Back button, refreshing, and shared links all work.
  const [route, setRoute] = useState(() => location.hash.slice(1));
  const routeRef = useRef(route);
  // Reloading on #play carries on with the saved game.
  const [game, setGame] = useState<Saved | null>(() => {
    if (location.hash !== '#play') return null;
    const saved = loadGame();
    return saved && { state: saved.state, settings: { ...saved.settings, speed: loadSettings().speed } };
  });
  const [gameKey, setGameKey] = useState(0);
  // Opened (or reloaded) straight onto the game: put the front page underneath it for Back.
  useEffect(() => {
    if (location.hash === '#play' && game) openGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const panels = useRef<(() => boolean) | null>(null);
  useEffect(() => {
    const onHash = () => {
      const next = location.hash.slice(1);
      const prev = routeRef.current;
      // Back with a panel open in a game closes the panel and stays in the game.
      if (next !== prev && GAME_ROUTES.has(prev) && panels.current?.()) {
        history.pushState(null, '', `#${prev}`);
        return;
      }
      routeRef.current = next;
      setRoute(next);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('popstate', onHash);
    };
  }, []);
  // Count each page view (anonymously; live site only).
  useEffect(() => countPage(route), [route]);
  const setPage = (to: string) => {
    routeRef.current = to;
    setRoute(to);
  };
  // The quiz in progress, kept while its "Read the rule" or guide links are open.
  const [quizRoute, setQuizRoute] = useState<string | null>(() => (location.hash.startsWith('#quiz/') ? location.hash.slice(1) : null));
  useEffect(() => {
    if (route.startsWith('quiz/')) setQuizRoute(route);
    else if (!route.startsWith('rules') && !route.startsWith('guide')) setQuizRoute(null);
  }, [route]);
  // How many pages deep we've gone within the app, so Back can use the browser's history.
  const depth = useRef(0);
  const go = (to: string) => {
    depth.current++;
    location.hash = to;
    setPage(to);
    window.scrollTo(0, 0);
  };
  /**
   * Open the game so that Back from it lands on the front page, even when the app was opened
   * straight onto a page (a shared link, or a reload) with nothing of ours underneath.
   */
  const openGame = () => {
    if (depth.current > 0) return swap('play');
    history.replaceState(null, '', location.pathname + location.search);
    history.pushState(null, '', '#play');
    depth.current = 1;
    setPage('play');
    window.scrollTo(0, 0);
  };
  /** Swap the current page for another, without adding a step to Back. */
  const swap = (to: string) => {
    history.replaceState(null, '', to ? `#${to}` : location.pathname + location.search);
    setPage(to);
    window.scrollTo(0, 0);
  };
  const back = () => {
    if (depth.current > 0) {
      depth.current--;
      history.back();
      return;
    }
    // Opened directly from a link: go up a level instead of leaving the app.
    const up = route.startsWith('quiz/') || route.startsWith('guide') || route === 'first-hand' || route === 'first-loner' || route === 'second-loner' || route === 'defending-alone' || route === 'defending' || route === 'why-euchre' || route === 'going-alone' || route === 'practice' || route === 'review-game' || route === 'weak-spots' ? 'learn' : route.startsWith('record/') ? 'record' : '';
    swap(up);
  };

  // The game shows only on #play: leaving it (Back, or the menu) puts it away, kept to resume.
  useEffect(() => {
    if (game && route !== 'play') setGame(null);
    if (!game && route === 'play') swap('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, route]);

  // The guided practice game: Easy bots, a short game, the coach on. Not saved.
  const [practiceSeed, setPracticeSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const practice = useMemo(() => newGame({ target: PRACTICE_TARGET, names: SEAT_NAMES, seed: practiceSeed }), [practiceSeed]);
  const noSave = useCallback(() => {}, []);
  // Play and review: a game against the Hard bots, reviewing hands as you go. Not saved.
  const [reviewSeed, setReviewSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const reviewGame = useMemo(() => newGame({ target: settings.target, names: SEAT_NAMES, seed: reviewSeed }), [reviewSeed, settings.target]);

  const changeSettings = (update: (s: Settings) => Settings) => {
    setSettings((prev) => {
      const next = update(prev);
      saveSettings(next);
      return next;
    });
  };

  const start = () => {
    const state = newGame({ target: settings.target, names: SEAT_NAMES, seed: Math.floor(Math.random() * 2 ** 31) });
    setGame({ state, settings });
    setGameKey((k) => k + 1);
  };

  const onSave = useCallback(
    (state: TableState) => {
      if (!game) return;
      const saved = { state, settings: game.settings };
      storeGame(saved);
      setResumable(state.stage === 'gameOver' ? null : saved);
    },
    [game],
  );

  if (!(game && route === 'play')) {
    const [page, arg] = [route.split('/')[0], route.split('/').slice(1).join('/') || null];
    const activeQuiz = route.startsWith('quiz/') ? route : quizRoute;
    const quiz =
      activeQuiz === 'quiz/rules' ? <RulesQuiz onBack={back} onRules={(sec) => go(`rules/${sec}`)} />
      : activeQuiz === 'quiz/bidding-beginner' ? <BiddingQuiz key="bidding-beginner" level="beginner" onBack={back} onGuide={(a) => go(`guide/${a}`)} />
      : activeQuiz === 'quiz/bidding' ? <BiddingQuiz key="bidding" level="seasoned" onBack={back} onGuide={(a) => go(`guide/${a}`)} />
      : activeQuiz === 'quiz/play-beginner' ? <PlayQuiz key="play-beginner" level="beginner" onBack={back} onGuide={(a) => go(`guide/${a}`)} />
      : activeQuiz === 'quiz/play' ? <PlayQuiz key="play" level="seasoned" onBack={back} onGuide={(a) => go(`guide/${a}`)} />
      : activeQuiz?.startsWith('quiz/topic/bid:') ? <BiddingQuiz key={activeQuiz} level="seasoned" topic={activeQuiz.slice(11)} onBack={back} onGuide={(a) => go(`guide/${a}`)} />
      : activeQuiz?.startsWith('quiz/topic/play:') ? <PlayQuiz key={activeQuiz} level="seasoned" topic={activeQuiz.slice(11)} onBack={back} onGuide={(a) => go(`guide/${a}`)} />
      : null;
    const other =
      page === 'rules' ? <Rules section={arg} onBack={back} />
      : page === 'about' ? <About onBack={back} onRecord={() => go('record')} />
      : page === 'record' ? <Record key={arg ?? ''} kind={arg} onBack={back} onGo={go} />
      : page === 'new-game' ? (
        <NewGame
          settings={settings}
          onChange={changeSettings}
          onStart={() => {
            start();
            openGame(); // the game takes this page's place, so Back from it lands on the front page
          }}
          canResume={!!resumable}
          onBack={back}
        />
      )
      : page === 'learn' ? <Learn onBack={back} onGo={go} />
      : page === 'weak-spots' ? <WeakSpots onBack={back} onGo={go} />
      : page === 'guide' ? <Guide section={arg} onBack={back} />
      : page === 'why-euchre' ? <WhyEuchre onBack={back} onGo={go} />
      : page === 'going-alone' ? <GoingAlone onBack={back} onGo={go} />
      : page === 'first-hand' ? <CoachedHand key="first-hand" hand={FIRST_HAND} onBack={back} onGo={go} />
      : page === 'first-loner' ? <CoachedHand key="first-loner" hand={FIRST_LONER} onBack={back} onGo={go} />
      : page === 'second-loner' ? <CoachedHand key="second-loner" hand={SECOND_LONER} onBack={back} onGo={go} />
      : page === 'defending-alone' ? <CoachedHand key="defending-alone" hand={DEFENDING_ALONE} onBack={back} onGo={go} />
      : page === 'defending' ? <CoachedHand key="defending" hand={DEFENDING_TOGETHER} onBack={back} onGo={go} />
      : page === 'practice' ? (
        <Game
          key={practiceSeed}
          initial={practice}
          settings={{ ...settings, difficulty: 'easy', target: PRACTICE_TARGET }}
          onSave={noSave}
          onHome={back}
          onNewGame={() => setPracticeSeed(Math.floor(Math.random() * 2 ** 31))}
          panels={panels}
          leaveLabel="Back to Learn & improve"
          coach
          onGo={go}
        />
      )
      : page === 'review-game' ? (
        <Game
          key={reviewSeed}
          initial={reviewGame}
          settings={{ ...settings, difficulty: 'hard' }}
          onSave={noSave}
          onHome={back}
          onNewGame={() => setReviewSeed(Math.floor(Math.random() * 2 ** 31))}
          panels={panels}
          leaveLabel="Back to Learn & improve"
          onRecord={() => go('record')}
        />
      )
      : null;
    // A quiz stays open underneath while you read a rule or the guide from it, so you keep your place.
    if (quiz) {
      const reading = route !== activeQuiz;
      return (
        <>
          <div hidden={reading}>{quiz}</div>
          {reading && other}
        </>
      );
    }
    if (other) {
      return (
        <>
          {page! in NAV_SCREENS && <SiteNav current={NAV_SCREENS[page!]!} route={route} onGo={go} />}
          {other}
        </>
      );
    }
  }

  if (game && route === 'play') {
    return (
      <Game
        key={gameKey}
        initial={game.state}
        settings={game.settings}
        onSave={onSave}
        onHome={back}
        onEnd={() => {
          storeGame(null);
          setResumable(null);
          back();
        }}
        onRestart={() => {
          const state = newGame({ target: game.settings.target, names: SEAT_NAMES, seed: Math.floor(Math.random() * 2 ** 31) });
          setGame({ state, settings: game.settings });
          setGameKey((k) => k + 1);
        }}
        onSettings={() => swap('new-game')}
        onNewGame={start}
        onRecord={() => swap('record')}
        panels={panels}
      />
    );
  }

  return (
    <Home
      onPlay={() => go('new-game')}
      onRules={() => go('rules')}
      onLearn={() => go('learn')}
      onAbout={() => go('about')}
      onRecord={() => go('record')}
      canResume={!!resumable}
      onResume={() => {
        if (!resumable) return;
        setGame({ state: resumable.state, settings: { ...resumable.settings, speed: settings.speed } });
        setGameKey((k) => k + 1);
        go('play');
      }}
    />
  );
}
