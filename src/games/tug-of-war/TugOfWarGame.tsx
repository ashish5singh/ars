"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { switchPlayer } from "@/app/actions";
import { saveLevelResult } from "@/app/games/tug-of-war/actions";
import { BigButton } from "@/components/BigButton";
import { EquationCard } from "@/components/EquationCard";
import { Keypad } from "@/components/Keypad";
import { LevelMap } from "@/components/LevelMap";
import { PlayerBadge } from "@/components/PlayerBadge";
import { ResultOverlay } from "@/components/ResultOverlay";
import { SolutionExplainer } from "@/components/SolutionExplainer";
import { TimerBar } from "@/components/TimerBar";
import { useSound } from "@/components/SoundProvider";
import { SoundToggle } from "@/components/SoundToggle";
import type { GameFlags } from "@/lib/flags";
import { playPath } from "@/lib/paths";
import type { GameProgress } from "@/lib/db/progress";
import {
  gameReducer,
  generateQuestion,
  initialState,
  mulberry32,
  scoreLabel,
  type GameAction,
  type GameState,
} from "@/games/tug-of-war/logic";
import { Scene } from "@/games/tug-of-war/Scene";
import { explain } from "@/lib/math/explain";

type Props = {
  player: { id: number; username: string; avatar: string };
  progress: GameProgress;
  bestStars: Record<string, number>;
  flags: GameFlags;
};

export function TugOfWarGame({
  player,
  progress: startingProgress,
  bestStars: startingStars,
  flags,
}: Props) {
  const { play } = useSound();
  const [view, setView] = useState<"map" | "play">("map");
  const [progress, setProgress] = useState(startingProgress);
  const [bestStars, setBestStars] = useState(startingStars);
  const [state, setState] = useState<GameState>(() =>
    initialState(startingProgress.currentLevel),
  );
  const [fuel, setFuel] = useState(1);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const rngRef = useRef(mulberry32(1));
  const attemptRef = useRef(0);
  const savedAttempt = useRef(-1);
  const soundMark = useRef("");

  const dispatch = useCallback((action: GameAction) => {
    setState((current) => gameReducer(current, action));
  }, []);

  function holdUnlock() {
    if (state.phase !== "won") return;
    const unlocked = state.level + 1;
    const stars = state.stars;
    const level = state.level;
    setProgress((current) => ({
      ...current,
      currentLevel: Math.max(current.currentLevel, unlocked),
      highestLevel: Math.max(current.highestLevel, unlocked),
    }));
    setBestStars((current) => {
      const key = String(level);
      if ((current[key] ?? 0) >= stars) return current;
      return { ...current, [key]: stars };
    });
  }

  function begin(level: number) {
    holdUnlock();
    attemptRef.current += 1;
    rngRef.current = mulberry32((Date.now() ^ (level * 997)) >>> 0);
    setState(initialState(level));
    setFuel(1);
    setSaveError(null);
    setView("play");
  }

  function startRound() {
    setFuel(1);
    dispatch({
      type: "start",
      question: generateQuestion(state.level, rngRef.current, null),
    });
  }

  const explaining =
    state.phase === "feedback" && state.feedback != null && state.feedback.kind !== "correct";

  const acknowledge = useCallback(() => {
    if (!state.question) return;
    dispatch({
      type: "continue",
      question: generateQuestion(state.level, rngRef.current, state.question),
    });
    setFuel(1);
  }, [dispatch, state.level, state.question]);

  useEffect(() => {
    if (state.phase !== "feedback" || state.feedback?.kind !== "correct" || !state.question) return;
    const level = state.level;
    const previous = state.question;
    const timer = window.setTimeout(() => {
      setFuel(1);
      dispatch({
        type: "continue",
        question: generateQuestion(level, rngRef.current, previous),
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.feedback?.kind, state.question, state.level, dispatch]);

  useEffect(() => {
    if (!flags.tugTimer || state.phase !== "asking") return;
    const started = performance.now();
    const total = flags.tugTimerSeconds * 1000;
    let frame = 0;
    let stopped = false;
    const tick = (now: number) => {
      if (stopped) return;
      const remaining = Math.max(0, 1 - (now - started) / total);
      setFuel(remaining);
      if (remaining <= 0) {
        dispatch({ type: "timeout" });
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(frame);
    };
  }, [flags.tugTimer, flags.tugTimerSeconds, state.phase, state.question, dispatch]);

  useEffect(() => {
    const mark = `${attemptRef.current}:${state.phase}:${state.correct}:${state.wrong}:${state.timeouts}`;
    if (soundMark.current === mark) return;
    soundMark.current = mark;
    if (state.phase === "won") play("win");
    else if (state.phase === "lost") play("lose");
    else if (state.phase === "feedback" && state.feedback) {
      if (state.feedback.kind === "correct") play("correct");
      else if (state.feedback.kind === "wrong") play("wrong");
      play("tug");
    }
  }, [state.phase, state.correct, state.wrong, state.timeouts, state.feedback, play]);

  useEffect(() => {
    if (state.phase !== "won" && state.phase !== "lost") return;
    const attempt = attemptRef.current;
    if (savedAttempt.current === attempt) return;
    savedAttempt.current = attempt;
    const won = state.phase === "won";
    void saveLevelResult({
      playerId: player.id,
      level: state.level,
      won,
      correct: state.correct,
      wrong: state.wrong,
      timeouts: state.timeouts,
    }).then((result) => {
      if (attemptRef.current !== attempt) return;
      if (!result.ok) {
        if (result.stale) return;
        setSaveError(result.error);
        return;
      }
      setProgress(result.progress);
      setBestStars(result.bestStars);
      setSaveError(null);
    });
  }, [
    state.phase,
    state.level,
    state.correct,
    state.wrong,
    state.timeouts,
    state.stars,
    saveAttempt,
    player.id,
  ]);

  useEffect(() => {
    if (view !== "play" || explaining) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (event.key >= "0" && event.key <= "9") {
        dispatch({ type: "digit", digit: event.key });
      } else if (event.key === "Backspace") {
        event.preventDefault();
        dispatch({ type: "backspace" });
      } else if (event.key === "Enter") {
        dispatch({ type: "submit" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, dispatch, explaining]);

  function retrySave() {
    savedAttempt.current = -1;
    setSaveAttempt((count) => count + 1);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-2 px-3 py-3 sm:gap-3 sm:px-5">
      <header className="flex items-center justify-between gap-2">
        <PlayerBadge username={player.username} avatar={player.avatar} />
        <div className="flex items-center gap-1.5">
          <Link
            href={playPath(player.id)}
            className="inline-flex min-h-12 items-center rounded-full bg-white/10 px-3 text-base font-bold ring-1 ring-white/15 sm:min-h-14 sm:px-4 sm:text-lg"
          >
            Games
          </Link>
          <SoundToggle />
          <form action={switchPlayer}>
            <button
              type="submit"
              className="min-h-12 rounded-full bg-white/10 px-3 text-base font-bold ring-1 ring-white/15 sm:min-h-14 sm:px-4 sm:text-lg"
            >
              Not you?
            </button>
          </form>
        </div>
      </header>

      {view === "map" ? (
        <LevelMap
          title="Robot Tug of War"
          blurb="Reach +10 to win the rope. Hit −5 and the robots take this one."
          subtitle={(level) => `Robot Mk-${level}`}
          currentLevel={
            state.phase === "won"
              ? Math.max(progress.currentLevel, state.level + 1)
              : progress.currentLevel
          }
          highestLevel={
            state.phase === "won"
              ? Math.max(progress.highestLevel, state.level + 1)
              : progress.highestLevel
          }
          bestStars={
            state.phase === "won"
              ? {
                  ...bestStars,
                  [String(state.level)]: Math.max(
                    bestStars[String(state.level)] ?? 0,
                    state.stars,
                  ),
                }
              : bestStars
          }
          onPlay={begin}
        />
      ) : (
        <div className="tug-play flex flex-1 flex-col gap-2 sm:gap-3">
          <p
            data-testid="score-chip"
            data-score={state.score}
            className="mx-auto w-fit rounded-full bg-white px-5 py-2 text-center text-xl font-bold text-[#142033] sm:text-2xl"
          >
            {scoreLabel(state.score)}
          </p>
          <Scene
            level={state.level}
            score={state.score}
            username={player.username}
            avatar={player.avatar}
          />
          {state.phase === "intro" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
              <p className="text-lg font-bold tracking-widest text-[#ffc857] uppercase">
                Level {state.level}
              </p>
              <h1 className="text-5xl font-bold">Robot Mk-{state.level}</h1>
              <p className="max-w-md text-2xl text-white/85">
                Answer the math to tug the rope. Get to +10. Don&apos;t let it reach −5.
              </p>
              <BigButton onClick={startRound}>Start tugging</BigButton>
              <button
                type="button"
                onClick={() => setView("map")}
                className="text-lg font-bold text-white/80"
              >
                Back to levels
              </button>
            </div>
          ) : (
            <>
              {explaining && state.question ? (
                <SolutionExplainer
                  explanation={explain(state.question, state.feedback?.said ?? "")}
                  onDone={acknowledge}
                />
              ) : (
                <>
                  {state.question ? (
                    <EquationCard
                      question={state.question}
                      typed={state.typed}
                      feedback={state.feedback}
                      timeoutLabel="Robots tugged!"
                    />
                  ) : null}
                  {flags.tugTimer && state.phase === "asking" ? (
                    <TimerBar fuel={fuel} seconds={flags.tugTimerSeconds} icon="🚀" />
                  ) : null}
                  <Keypad
                    disabled={state.phase !== "asking"}
                    onDigit={(digit) => dispatch({ type: "digit", digit })}
                    onBackspace={() => dispatch({ type: "backspace" })}
                    onSubmit={() => dispatch({ type: "submit" })}
                  />
                </>
              )}
            </>
          )}
          {saveError ? (
            <p role="alert" className="text-center text-lg font-bold text-[#ffb4b4]">
              {saveError}{" "}
              <button type="button" className="underline" onClick={retrySave}>
                Try saving again
              </button>
            </p>
          ) : null}
        </div>
      )}

      {view === "play" && (state.phase === "won" || state.phase === "lost") ? (
        <ResultOverlay
          kind={state.phase}
          level={state.level}
          stars={state.stars}
          winTitle={`Level ${state.level + 1} unlocked!`}
          winDetail="You pulled the robots over."
          loseTitle="The robots got this one — try again!"
          loseDetail="The rope slipped. You can pull it back."
          loseMark="🤖"
          onNext={() => begin(state.level + 1)}
          onRetry={() => begin(state.level)}
          onMap={() => {
            holdUnlock();
            setView("map");
          }}
        />
      ) : null}
    </main>
  );
}
