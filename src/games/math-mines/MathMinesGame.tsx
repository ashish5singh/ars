"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { switchPlayer } from "@/app/actions";
import { buyGear, saveMinesLevel, unequipGear, wearGear } from "@/app/games/math-mines/actions";
import { BigButton } from "@/components/BigButton";
import { LevelMap } from "@/components/LevelMap";
import { PlayerBadge } from "@/components/PlayerBadge";
import { ResultOverlay } from "@/components/ResultOverlay";
import { SoundToggle } from "@/components/SoundToggle";
import { useSound } from "@/components/SoundProvider";
import { Armoury } from "@/games/math-mines/Armoury";
import { Board } from "@/games/math-mines/Board";
import { HudBar } from "@/games/math-mines/HudBar";
import { QuestionSheet } from "@/games/math-mines/QuestionSheet";
import { Warrior } from "@/games/math-mines/Warrior";
import { parseItem, rollChest } from "@/games/math-mines/gear";
import {
  createBoard,
  initialState,
  minesReducer,
  sweepChests,
  type MinesAction,
  type MinesState,
} from "@/games/math-mines/logic";
import type { GameFlags } from "@/lib/flags";
import { explain } from "@/lib/math/explain";
import { generateQuestion, mulberry32 } from "@/lib/math/questions";
import { playPath } from "@/lib/paths";
import type { GameProgress } from "@/lib/db/progress";
import type { Warrior as WarriorLoadout } from "@/lib/db/warrior";

type Props = {
  player: { id: number; username: string; avatar: string };
  progress: GameProgress;
  bestStars: Record<string, number>;
  warrior: WarriorLoadout;
  flags: GameFlags;
};

export function MathMinesGame({
  player,
  progress: startingProgress,
  bestStars: startingStars,
  warrior: startingWarrior,
  flags,
}: Props) {
  const router = useRouter();
  const { play } = useSound();
  const [view, setView] = useState<"map" | "armoury" | "play">("map");
  const [progress, setProgress] = useState(startingProgress);
  const [bestStars, setBestStars] = useState(startingStars);
  const [warrior, setWarrior] = useState(startingWarrior);
  const [state, setState] = useState<MinesState>(() =>
    initialState(startingProgress.currentLevel, flags.minesLives),
  );
  const [fuel, setFuel] = useState(1);
  const [saveError, setSaveError] = useState<string | null>(null);
  const rngRef = useRef(mulberry32(1));
  const attemptRef = useRef(0);
  const savedAttempt = useRef(-1);
  const heard = useRef({ phase: "", coins: 0, items: 0, correct: 0, wrong: 0, timeouts: 0 });

  const dispatch = useCallback((action: MinesAction) => {
    setState((current) => minesReducer(current, action));
  }, []);

  function applySave(result: Awaited<ReturnType<typeof saveMinesLevel>>) {
    if (!result.ok) {
      if (result.stale) return;
      setSaveError(result.error);
      return;
    }
    setProgress(result.progress);
    setBestStars(result.bestStars);
    setWarrior(result.warrior);
    setSaveError(null);
  }

  function ownedIds(haulItems: string[]) {
    return [...warrior.items.map((item) => item.itemId), ...haulItems];
  }

  function begin(level: number) {
    attemptRef.current += 1;
    savedAttempt.current = -1;
    rngRef.current = mulberry32((Date.now() ^ (level * 997)) >>> 0);
    setState(initialState(level, flags.minesLives));
    setFuel(1);
    setSaveError(null);
    setView("play");
  }

  function enterDungeon() {
    const board = createBoard(state.level, rngRef.current);
    dispatch({
      type: "start",
      tiles: board.tiles,
      cols: board.cols,
      rows: board.rows,
      lives: flags.minesLives,
    });
  }

  function openTile(index: number) {
    const tile = state.tiles.find((item) => item.index === index);
    if (!tile || state.phase !== "board") return;
    if (tile.kind === "mine" && !tile.defused) {
      dispatch({
        type: "open",
        index,
        question: generateQuestion(state.level, rngRef.current, state.question),
      });
      setFuel(1);
      return;
    }
    if (tile.revealed) return;
    if (tile.kind === "chest") {
      dispatch({
        type: "open",
        index,
        chest: rollChest(state.level, ownedIds(state.haul.items), rngRef.current),
      });
      return;
    }
    dispatch({ type: "open", index });
  }

  const finishAnswer = useCallback(() => {
    const lastArmed =
      state.tiles.filter((tile) => tile.kind === "mine" && !tile.defused).length === 1;
    const right = state.question != null && Number(state.typed) === state.question.answer;
    const owned = [...warrior.items.map((item) => item.itemId), ...state.haul.items];
    const sweep =
      right && lastArmed ? sweepChests(state.tiles, state.level, owned, rngRef.current) : undefined;
    dispatch({ type: "submit", sweep });
  }, [dispatch, state.haul.items, state.level, state.question, state.tiles, state.typed, warrior.items]);

  const acknowledge = useCallback(() => {
    dispatch({ type: "ack" });
  }, [dispatch]);

  function bank(outcome: "left") {
    void saveMinesLevel({
      playerId: player.id,
      level: state.level,
      outcome,
      correct: state.correct,
      wrong: state.wrong,
      timeouts: state.timeouts,
      coins: state.haul.coins,
      items: state.haul.items,
    }).then(applySave);
  }

  function leave(to: "map" | "hub") {
    if (state.phase === "board" || state.phase === "question" || state.phase === "feedback") {
      bank("left");
    }
    if (to === "hub") router.push(playPath(player.id));
    else setView("map");
  }

  useEffect(() => {
    if (!flags.minesTimer || state.phase !== "question") return;
    const started = performance.now();
    const total = flags.minesTimerSeconds * 1000;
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
  }, [flags.minesTimer, flags.minesTimerSeconds, state.phase, state.question, dispatch]);

  useEffect(() => {
    const prev = heard.current;
    const changed =
      prev.phase !== state.phase ||
      prev.coins !== state.haul.coins ||
      prev.items !== state.haul.items.length ||
      prev.correct !== state.correct ||
      prev.wrong !== state.wrong ||
      prev.timeouts !== state.timeouts;
    if (!changed) return;
    heard.current = {
      phase: state.phase,
      coins: state.haul.coins,
      items: state.haul.items.length,
      correct: state.correct,
      wrong: state.wrong,
      timeouts: state.timeouts,
    };
    if (state.phase === "won") play("win");
    else if (state.phase === "lost") play("lose");
    else if (state.phase === "feedback") play(state.missKind === "timeout" ? "fizz" : "wrong");
    else if (state.phase === "board" && prev.phase !== "intro" && prev.phase !== "") {
      if (state.haul.items.length > prev.items) play("chest");
      if (state.haul.coins > prev.coins) play("coin");
      if (state.correct > prev.correct) play("correct");
      if (
        state.haul.items.length === prev.items &&
        state.haul.coins === prev.coins &&
        state.correct === prev.correct
      ) {
        play("flip");
      }
    }
  }, [
    play,
    state.correct,
    state.haul.coins,
    state.haul.items.length,
    state.missKind,
    state.phase,
    state.timeouts,
    state.wrong,
  ]);

  useEffect(() => {
    if (state.phase !== "won" && state.phase !== "lost") return;
    const attempt = attemptRef.current;
    if (savedAttempt.current === attempt) return;
    savedAttempt.current = attempt;
    void saveMinesLevel({
      playerId: player.id,
      level: state.level,
      outcome: state.phase,
      correct: state.correct,
      wrong: state.wrong,
      timeouts: state.timeouts,
      coins: state.haul.coins,
      items: state.haul.items,
    }).then(applySave);
  }, [
    player.id,
    state.correct,
    state.haul.coins,
    state.haul.items,
    state.level,
    state.phase,
    state.timeouts,
    state.wrong,
  ]);

  useEffect(() => {
    if (view !== "play" || state.phase === "feedback") return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (event.key >= "0" && event.key <= "9") dispatch({ type: "digit", digit: event.key });
      else if (event.key === "Backspace") {
        event.preventDefault();
        dispatch({ type: "backspace" });
      } else if (event.key === "Enter" && state.phase === "question") finishAnswer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, finishAnswer, state.phase, view]);

  async function shop(kind: "buy" | "wear" | "off", itemId: string) {
    const result =
      kind === "buy"
        ? await buyGear({ playerId: player.id, itemId })
        : kind === "off"
          ? await unequipGear({ playerId: player.id, itemId })
          : await wearGear({ playerId: player.id, itemId });
    applySave(result);
  }

  const minesLeft = state.tiles.filter((tile) => tile.kind === "mine" && !tile.defused).length;
  const explaining = state.phase === "feedback";
  const wallet = warrior.coins;
  const shownCoins =
    state.phase === "won" || state.phase === "lost" ? wallet : wallet + state.haul.coins;
  const worn = warrior.items.map((item) => ({ ...item }));
  for (const id of state.haul.items) {
    const found = parseItem(id);
    if (!found) continue;
    const current = worn.find(
      (item) => item.equipped && parseItem(item.itemId)?.slot === found.slot,
    );
    const currentTier = current ? (parseItem(current.itemId)?.tier ?? 0) : 0;
    if (found.tier < currentTier) continue;
    if (current) current.equipped = false;
    const already = worn.find((item) => item.itemId === id);
    if (already) already.equipped = true;
    else worn.push({ itemId: id, equipped: true });
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-3 px-3 py-3">
      <header className="flex items-center justify-between gap-2">
        <PlayerBadge username={player.username} avatar={player.avatar} />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => leave("hub")}
            className="inline-flex min-h-12 items-center rounded-full bg-white/10 px-3 text-base font-bold ring-1 ring-white/15"
          >
            Games
          </button>
          <SoundToggle />
          <form action={switchPlayer}>
            <button
              type="submit"
              className="min-h-12 rounded-full bg-white/10 px-3 text-base font-bold ring-1 ring-white/15"
            >
              Not you?
            </button>
          </form>
        </div>
      </header>

      {view === "armoury" ? (
        <Armoury
          avatar={player.avatar}
          coins={wallet}
          highestLevel={progress.highestLevel}
          items={warrior.items}
          onBuy={(itemId) => void shop("buy", itemId)}
          onWear={(itemId) => void shop("wear", itemId)}
          onTakeOff={(itemId) => void shop("off", itemId)}
          onClose={() => setView("map")}
        />
      ) : null}

      {view === "map" ? (
        <>
          <LevelMap
            title="Math Mines"
            blurb="Open the castle tiles. Solve every mine. Hearts refill when a level starts."
            subtitle={(level) => `Dungeon ${level}`}
            currentLevel={progress.currentLevel}
            highestLevel={progress.highestLevel}
            bestStars={bestStars}
            onPlay={begin}
          />
          <BigButton tone="ghost" onClick={() => setView("armoury")}>
            Armoury · 🪙 {wallet}
          </BigButton>
        </>
      ) : null}

      {view === "play" ? (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <aside className="flex items-center justify-between gap-3 rounded-[1.6rem] bg-[#152238] p-3 ring-1 ring-white/10 lg:w-72 lg:flex-col">
            <div className="lg:hidden">
              <Warrior avatar={player.avatar} items={worn} compact />
            </div>
            <div className="hidden lg:block">
              <Warrior avatar={player.avatar} items={worn} />
            </div>
            <HudBar lives={state.lives} coins={shownCoins} minesLeft={minesLeft} />
          </aside>
          <div className="flex flex-1 flex-col gap-3">
            {state.phase === "intro" ? (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <h1 className="text-5xl font-bold">Dungeon {state.level}</h1>
                <p className="max-w-md text-2xl text-[#f6d7a7]">
                  Find the mines and solve them. You have {flags.minesLives} hearts for this level.
                </p>
                <BigButton onClick={enterDungeon}>Enter the dungeon</BigButton>
              </div>
            ) : (
              <Board cols={state.cols} tiles={state.tiles} locked={state.phase !== "board"} onOpen={openTile} />
            )}
            <button type="button" onClick={() => leave("map")} className="text-lg font-bold text-white/80">
              Back to levels
            </button>
            {saveError ? (
              <p role="alert" className="text-center text-lg font-bold text-[#ffb4b4]">
                {saveError}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {view === "play" && state.question && (state.phase === "question" || explaining) ? (
        <QuestionSheet
          question={state.question}
          typed={state.typed}
          feedback={null}
          explaining={explaining}
          explanation={explaining ? explain(state.question, state.typed) : null}
          showTimer={flags.minesTimer && state.phase === "question"}
          fuel={fuel}
          seconds={flags.minesTimerSeconds}
          onDigit={(digit) => dispatch({ type: "digit", digit })}
          onBackspace={() => dispatch({ type: "backspace" })}
          onSubmit={finishAnswer}
          onDone={acknowledge}
        />
      ) : null}

      {view === "play" && (state.phase === "won" || state.phase === "lost") ? (
        <ResultOverlay
          kind={state.phase}
          level={state.level}
          stars={state.stars}
          winTitle={`Level ${state.level + 1} unlocked!`}
          winDetail={`The dungeon is clear. You packed 🪙 ${state.haul.coins}.`}
          loseTitle="The dungeon keeps this one."
          loseDetail="Your loot is safe. A new board is waiting."
          loseMark="🏰"
          onNext={() => begin(state.level + 1)}
          onRetry={() => begin(state.level)}
          onMap={() => setView("map")}
          extra={
            <BigButton tone="ghost" onClick={() => setView("armoury")}>
              Armoury
            </BigButton>
          }
        />
      ) : null}
    </main>
  );
}
