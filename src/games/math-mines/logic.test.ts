import { describe, expect, it } from "vitest";
import { mulberry32, type Question } from "@/lib/math/questions";
import { boardSpec } from "./gear";
import {
  createBoard,
  initialState,
  minesReducer,
  type MinesState,
  type Tile,
} from "./logic";

const twoPlusTwo: Question = { a: 2, b: 2, op: "+", answer: 4 };

function tile(index: number, kind: Tile["kind"], coins = 0): Tile {
  return { index, kind, coins, revealed: false, defused: false, cracked: false };
}

function start(lives = 10): MinesState {
  return minesReducer(initialState(1, lives), {
    type: "start",
    cols: 2,
    rows: 2,
    lives,
    tiles: [tile(0, "mine"), tile(1, "coins", 3), tile(2, "chest"), tile(3, "dust")],
  });
}

describe("boards", () => {
  it("uses the level sizes and the same board for a seed", () => {
    expect(boardSpec(1)).toMatchObject({ cols: 4, rows: 4, mines: 6, chests: 1 });
    expect(boardSpec(2).mines).toBe(7);
    expect(boardSpec(3)).toMatchObject({ cols: 5, rows: 4, mines: 8, chests: 1 });
    expect(boardSpec(5).mines).toBe(10);
    expect(boardSpec(6)).toMatchObject({ cols: 5, rows: 5, mines: 11, chests: 2 });
    expect(boardSpec(9).mines).toBe(12);
    expect(boardSpec(10)).toMatchObject({ cols: 5, rows: 6, mines: 15, chests: 2 });

    const first = createBoard(4, mulberry32(9));
    const second = createBoard(4, mulberry32(9));
    expect(second).toEqual(first);
    expect(first.tiles.filter((item) => item.kind === "chest")).toHaveLength(1);
  });
});

describe("mines reducer", () => {
  it("adds loot, then opens a mine", () => {
    let state = start();
    state = minesReducer(state, { type: "open", index: 1 });
    expect(state.haul.coins).toBe(3);
    expect(state.tiles[1]?.revealed).toBe(true);
    state = minesReducer(state, { type: "open", index: 2, chest: { itemId: "boots-1" } });
    expect(state.haul.items).toEqual(["boots-1"]);
    state = minesReducer(state, { type: "open", index: 0, question: twoPlusTwo });
    expect(state.phase).toBe("question");
    expect(state.question).toEqual(twoPlusTwo);
  });

  it("pays for a defused mine and waits on a miss", () => {
    let state = minesReducer(initialState(1, 10), {
      type: "start",
      cols: 1,
      rows: 2,
      lives: 10,
      tiles: [tile(0, "mine"), tile(1, "mine")],
    });
    state = minesReducer(state, { type: "open", index: 0, question: twoPlusTwo });
    state = minesReducer(state, { type: "digit", digit: "4" });
    state = minesReducer(state, { type: "submit" });
    expect(state.phase).toBe("board");
    expect(state.tiles[0]?.defused).toBe(true);
    expect(state.haul.coins).toBe(1);

    state = minesReducer(initialState(1, 10), {
      type: "start",
      cols: 1,
      rows: 2,
      lives: 10,
      tiles: [tile(0, "mine"), tile(1, "mine")],
    });
    state = minesReducer(state, { type: "open", index: 0, question: twoPlusTwo });
    state = minesReducer(state, { type: "digit", digit: "0" });
    state = minesReducer(state, { type: "submit" });
    expect(state.phase).toBe("feedback");
    expect(state.lives).toBe(9);
    expect(minesReducer(state, { type: "open", index: 1, question: twoPlusTwo }).phase).toBe(
      "feedback",
    );
    state = minesReducer(state, { type: "ack" });
    expect(state.phase).toBe("board");
    expect(state.lives).toBe(9);
    expect(state.tiles[0]?.cracked).toBe(true);
    expect(state.tiles[0]?.defused).toBe(false);
  });

  it("keeps hearts down across mines and refills only on a new attempt", () => {
    let state = minesReducer(initialState(1, 4), {
      type: "start",
      cols: 1,
      rows: 2,
      lives: 4,
      tiles: [tile(0, "mine"), tile(1, "mine")],
    });
    const miss = (current: MinesState, index: number) => {
      let next = minesReducer(current, { type: "open", index, question: twoPlusTwo });
      next = minesReducer(next, { type: "digit", digit: "1" });
      next = minesReducer(next, { type: "submit" });
      return minesReducer(next, { type: "ack" });
    };
    state = miss(state, 0);
    expect(state.lives).toBe(3);
    state = miss(state, 1);
    expect(state.lives).toBe(2);
    const retry = minesReducer(initialState(1, 4), {
      type: "start",
      cols: 1,
      rows: 1,
      lives: 4,
      tiles: [tile(0, "mine")],
    });
    expect(retry.lives).toBe(4);
    expect(retry.livesMax).toBe(4);
  });

  it("shows the explainer before a loss, then a win sweeps the board", () => {
    let state = minesReducer(initialState(1, 1), {
      type: "start",
      cols: 1,
      rows: 1,
      lives: 1,
      tiles: [tile(0, "mine")],
    });
    state = minesReducer(state, { type: "open", index: 0, question: twoPlusTwo });
    state = minesReducer(state, { type: "timeout" });
    expect(state.phase).toBe("feedback");
    expect(state.pendingEnd).toBe("lost");
    expect(state.lives).toBe(0);
    expect(state.timeouts).toBe(1);
    state = minesReducer(state, { type: "ack" });
    expect(state.phase).toBe("lost");
    expect(state.tiles[0]?.revealed).toBe(true);

    let won = minesReducer(initialState(1, 3), {
      type: "start",
      cols: 1,
      rows: 3,
      lives: 3,
      tiles: [tile(0, "mine"), tile(1, "coins", 4), tile(2, "chest")],
    });
    won = minesReducer(won, { type: "open", index: 0, question: twoPlusTwo });
    won = minesReducer(won, { type: "digit", digit: "4" });
    won = minesReducer(won, {
      type: "submit",
      sweep: [{ index: 2, itemId: "helmet-1" }],
    });
    expect(won.phase).toBe("won");
    expect(won.tiles.every((item) => item.revealed)).toBe(true);
    expect(won.haul.items).toEqual(["helmet-1"]);
    expect(won.haul.coins).toBe(1 + 5 + 5 + 4);
    expect(won.stars).toBe(3);
  });
});
