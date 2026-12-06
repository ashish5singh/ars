import { generateQuestion, type Question, type Rng } from "@/lib/math/questions";
import { starsFor } from "@/lib/stars";
import {
  boardSpec,
  rollChest,
  tierForLevel,
  type ChestRoll,
} from "@/games/math-mines/gear";

export type TileKind = "mine" | "chest" | "coins" | "dust";

export type Tile = {
  index: number;
  kind: TileKind;
  coins: number;
  revealed: boolean;
  defused: boolean;
  cracked: boolean;
};

export type Haul = { coins: number; items: string[] };

export type SweepDrop = { index: number; itemId?: string; coins?: number };

export type MinesPhase = "intro" | "board" | "question" | "feedback" | "won" | "lost";

export type MinesState = {
  level: number;
  phase: MinesPhase;
  cols: number;
  rows: number;
  tiles: Tile[];
  lives: number;
  livesMax: number;
  active: number | null;
  question: Question | null;
  typed: string;
  pendingEnd: "lost" | null;
  haul: Haul;
  correct: number;
  wrong: number;
  timeouts: number;
  stars: number;
  missKind: "wrong" | "timeout" | null;
};

export type MinesAction =
  | { type: "start"; tiles: Tile[]; cols: number; rows: number; lives: number }
  | { type: "open"; index: number; question?: Question; chest?: ChestRoll }
  | { type: "digit"; digit: string }
  | { type: "backspace" }
  | { type: "submit"; sweep?: SweepDrop[] }
  | { type: "timeout" }
  | { type: "ack" };

export function createBoard(level: number, rng: Rng): { cols: number; rows: number; tiles: Tile[] } {
  const spec = boardSpec(level);
  const total = spec.cols * spec.rows;
  const scale = tierForLevel(level);
  const rest = total - spec.mines - spec.chests;
  const coinCount = Math.round((rest * 2) / 3);
  const kinds: TileKind[] = [
    ...Array.from({ length: spec.mines }, () => "mine" as const),
    ...Array.from({ length: spec.chests }, () => "chest" as const),
    ...Array.from({ length: coinCount }, () => "coins" as const),
    ...Array.from({ length: rest - coinCount }, () => "dust" as const),
  ];
  const order = Array.from({ length: total }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    const swap = Math.floor(rng() * (index + 1));
    const current = order[index];
    const other = order[swap];
    if (current === undefined || other === undefined) continue;
    order[index] = other;
    order[swap] = current;
  }
  const tiles: Tile[] = Array.from({ length: total }, (_, index) => ({
    index,
    kind: "dust",
    coins: 0,
    revealed: false,
    defused: false,
    cracked: false,
  }));
  order.forEach((index, place) => {
    const kind = kinds[place] ?? "dust";
    const tile = tiles[index];
    if (!tile) return;
    tile.kind = kind;
    if (kind === "coins") tile.coins = (1 + Math.floor(rng() * 3)) * scale;
  });
  return { cols: spec.cols, rows: spec.rows, tiles };
}

export function initialState(level: number, lives: number): MinesState {
  return {
    level,
    phase: "intro",
    cols: boardSpec(level).cols,
    rows: boardSpec(level).rows,
    tiles: [],
    lives,
    livesMax: lives,
    active: null,
    question: null,
    typed: "",
    pendingEnd: null,
    haul: { coins: 0, items: [] },
    correct: 0,
    wrong: 0,
    timeouts: 0,
    stars: 0,
    missKind: null,
  };
}

function replaceTile(tiles: Tile[], index: number, next: Tile): Tile[] {
  return tiles.map((tile) => (tile.index === index ? next : tile));
}

function armedMines(tiles: Tile[]): number {
  return tiles.filter((tile) => tile.kind === "mine" && !tile.defused).length;
}

function finishWin(state: MinesState, tiles: Tile[], sweep: SweepDrop[]): MinesState {
  const scale = tierForLevel(state.level);
  let coins = state.haul.coins + 5 * scale;
  if (state.wrong + state.timeouts === 0) coins += 5 * scale;
  const items = [...state.haul.items];
  const drops = new Map(sweep.map((drop) => [drop.index, drop]));
  const nextTiles = tiles.map((tile) => {
    if (tile.kind === "coins" && !tile.revealed) {
      coins += tile.coins;
      return { ...tile, revealed: true };
    }
    if (tile.kind === "chest" && !tile.revealed) {
      const drop = drops.get(tile.index);
      if (drop?.itemId) items.push(drop.itemId);
      if (drop?.coins) coins += drop.coins;
      return { ...tile, revealed: true };
    }
    if (!tile.revealed) return { ...tile, revealed: true };
    return tile;
  });
  return {
    ...state,
    phase: "won",
    tiles: nextTiles,
    haul: { coins, items },
    question: null,
    typed: "",
    active: null,
    pendingEnd: null,
    stars: starsFor(state.wrong, state.timeouts),
    missKind: null,
  };
}

export function sweepChests(
  tiles: Tile[],
  level: number,
  owned: readonly string[],
  rng: Rng,
): SweepDrop[] {
  const have = [...owned];
  const drops: SweepDrop[] = [];
  for (const tile of tiles) {
    if (tile.kind !== "chest" || tile.revealed) continue;
    const roll = rollChest(level, have, rng);
    if ("itemId" in roll) {
      have.push(roll.itemId);
      drops.push({ index: tile.index, itemId: roll.itemId });
    } else {
      drops.push({ index: tile.index, coins: roll.coins });
    }
  }
  return drops;
}

export { generateQuestion };

export function minesReducer(state: MinesState, action: MinesAction): MinesState {
  switch (action.type) {
    case "start": {
      if (state.phase !== "intro") return state;
      return {
        ...state,
        phase: "board",
        tiles: action.tiles,
        cols: action.cols,
        rows: action.rows,
        lives: action.lives,
        livesMax: action.lives,
        haul: { coins: 0, items: [] },
        correct: 0,
        wrong: 0,
        timeouts: 0,
        stars: 0,
        pendingEnd: null,
        question: null,
        typed: "",
        active: null,
        missKind: null,
      };
    }
    case "open": {
      if (state.phase !== "board") return state;
      const tile = state.tiles.find((item) => item.index === action.index);
      if (!tile) return state;
      if (tile.kind === "mine") {
        if (tile.defused || !action.question) return state;
        return {
          ...state,
          phase: "question",
          active: tile.index,
          question: action.question,
          typed: "",
          missKind: null,
        };
      }
      if (tile.revealed) return state;
      if (tile.kind === "coins") {
        return {
          ...state,
          tiles: replaceTile(state.tiles, tile.index, { ...tile, revealed: true }),
          haul: { ...state.haul, coins: state.haul.coins + tile.coins },
        };
      }
      if (tile.kind === "dust") {
        return {
          ...state,
          tiles: replaceTile(state.tiles, tile.index, { ...tile, revealed: true }),
        };
      }
      if (!action.chest) return state;
      const haul: Haul = {
        coins: state.haul.coins + ("coins" in action.chest ? action.chest.coins : 0),
        items:
          "itemId" in action.chest
            ? [...state.haul.items, action.chest.itemId]
            : [...state.haul.items],
      };
      return {
        ...state,
        tiles: replaceTile(state.tiles, tile.index, { ...tile, revealed: true }),
        haul,
      };
    }
    case "digit": {
      if (state.phase !== "question") return state;
      if (!/^[0-9]$/.test(action.digit)) return state;
      if (state.typed.length >= 6) return state;
      const typed = state.typed === "0" ? action.digit : state.typed + action.digit;
      return { ...state, typed };
    }
    case "backspace": {
      if (state.phase !== "question") return state;
      return { ...state, typed: state.typed.slice(0, -1) };
    }
    case "submit": {
      if (state.phase !== "question" || !state.question || state.typed === "" || state.active == null) {
        return state;
      }
      const right = Number(state.typed) === state.question.answer;
      const tile = state.tiles.find((item) => item.index === state.active);
      if (!tile) return state;
      if (!right) {
        const lives = state.lives - 1;
        const wrong = state.wrong + 1;
        return {
          ...state,
          lives,
          wrong,
          phase: "feedback",
          pendingEnd: lives <= 0 ? "lost" : null,
          missKind: "wrong",
        };
      }
      const scale = tierForLevel(state.level);
      const tiles = replaceTile(state.tiles, tile.index, {
        ...tile,
        revealed: true,
        defused: true,
        cracked: false,
      });
      const next: MinesState = {
        ...state,
        tiles,
        correct: state.correct + 1,
        haul: { ...state.haul, coins: state.haul.coins + scale },
        question: null,
        typed: "",
        active: null,
        phase: "board",
        missKind: null,
      };
      if (armedMines(tiles) === 0) return finishWin(next, tiles, action.sweep ?? []);
      return next;
    }
    case "timeout": {
      if (state.phase !== "question" || !state.question || state.active == null) return state;
      const lives = state.lives - 1;
      return {
        ...state,
        lives,
        timeouts: state.timeouts + 1,
        phase: "feedback",
        pendingEnd: lives <= 0 ? "lost" : null,
        missKind: "timeout",
      };
    }
    case "ack": {
      if (state.phase !== "feedback" || state.active == null) return state;
      if (state.pendingEnd === "lost") {
        return {
          ...state,
          phase: "lost",
          tiles: state.tiles.map((tile) => ({ ...tile, revealed: true })),
          question: null,
          active: null,
        };
      }
      const tile = state.tiles.find((item) => item.index === state.active);
      const tiles = tile
        ? replaceTile(state.tiles, tile.index, { ...tile, revealed: true, cracked: true })
        : state.tiles;
      return {
        ...state,
        phase: "board",
        tiles,
        question: null,
        typed: "",
        active: null,
        pendingEnd: null,
        missKind: null,
      };
    }
    default:
      return state;
  }
}
