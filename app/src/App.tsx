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
import { FirstHand } from './learn/FirstHand.tsx';
import { WhyEuchre } from './learn/WhyEuchre.tsx';
import { newGame, type TableState } from './game/table.ts';
import { SEAT_NAMES } from './config.ts';
import { loadSettings, saveSettings, type Settings } from './settings.ts';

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

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [game, setGame] = useState<Saved | null>(null);
  const [resumable, setResumable] = useState<Saved | null>(loadGame);
  const [gameKey, setGameKey] = useState(0);
  // Pages other than the front page and the game have their own address (#rules, #learn,
  // #guide/<section>, #quiz/<name>), so the browser's back button and shared links work.
  const [route, setRoute] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const onHash = () => setRoute(location.hash.slice(1));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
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
    window.scrollTo(0, 0);
  };
  const back = () => {
    if (depth.current > 0) {
      depth.current--;
      history.back();
      return;
    }
    // Opened directly from a link: go up a level instead of leaving the app.
    const up = route.startsWith('quiz/') || route.startsWith('guide') || route === 'first-hand' || route === 'why-euchre' || route === 'practice' || route === 'review-game' || route === 'weak-spots' ? 'learn' : '';
    history.replaceState(null, '', up ? `#${up}` : location.pathname + location.search);
    setRoute(up);
  };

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

  if (!game) {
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
      : page === 'about' ? <About onBack={back} />
      : page === 'new-game' ? (
        <NewGame
          settings={settings}
          onChange={changeSettings}
          onStart={() => {
            start();
            back(); // the front page sits under the game, so leaving it lands there
          }}
          canResume={!!resumable}
          onBack={back}
        />
      )
      : page === 'learn' ? <Learn onBack={back} onGo={go} />
      : page === 'weak-spots' ? <WeakSpots onBack={back} onGo={go} />
      : page === 'guide' ? <Guide section={arg} onBack={back} />
      : page === 'why-euchre' ? <WhyEuchre onBack={back} onGo={go} />
      : page === 'first-hand' ? <FirstHand onBack={back} onGo={go} />
      : page === 'practice' ? (
        <Game
          key={practiceSeed}
          initial={practice}
          settings={{ ...settings, difficulty: 'easy', target: PRACTICE_TARGET }}
          onSave={noSave}
          onHome={back}
          onNewGame={() => setPracticeSeed(Math.floor(Math.random() * 2 ** 31))}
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
          leaveLabel="Back to Learn & improve"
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
    if (other) return other;
  }

  if (game) {
    return (
      <Game
        key={gameKey}
        initial={game.state}
        settings={game.settings}
        onSave={onSave}
        onHome={() => setGame(null)}
        onEnd={() => {
          storeGame(null);
          setResumable(null);
          setGame(null);
        }}
        onRestart={() => {
          const state = newGame({ target: game.settings.target, names: SEAT_NAMES, seed: Math.floor(Math.random() * 2 ** 31) });
          setGame({ state, settings: game.settings });
          setGameKey((k) => k + 1);
        }}
        onSettings={() => {
          setGame(null);
          go('new-game');
        }}
        onNewGame={start}
      />
    );
  }

  return (
    <Home
      onPlay={() => go('new-game')}
      onRules={() => go('rules')}
      onLearn={() => go('learn')}
      onAbout={() => go('about')}
      canResume={!!resumable}
      onResume={() => {
        if (!resumable) return;
        setGame({ state: resumable.state, settings: { ...resumable.settings, speed: settings.speed } });
        setGameKey((k) => k + 1);
      }}
    />
  );
}
