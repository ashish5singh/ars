import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/math/questions";
import {
  SLOTS,
  boardSpec,
  itemId,
  maxCoinsForLevel,
  price,
  rollChest,
  tierForLevel,
} from "./gear";
import { createBoard } from "./logic";

describe("gear economy", () => {
  it("unlocks tiers on the castle ladder", () => {
    expect(tierForLevel(1)).toBe(1);
    expect(tierForLevel(2)).toBe(2);
    expect(tierForLevel(5)).toBe(4);
    expect(tierForLevel(6)).toBe(5);
    expect(tierForLevel(8)).toBe(6);
    expect(tierForLevel(10)).toBe(7);
    expect(tierForLevel(12)).toBe(8);
    expect(tierForLevel(20)).toBe(8);
  });

  it("prices a wooden set at 41 and a star set at 328", () => {
    const wooden = SLOTS.reduce((sum, slot) => sum + price(itemId(slot, 1)), 0);
    const star = SLOTS.reduce((sum, slot) => sum + price(itemId(slot, 8)), 0);
    expect(wooden).toBe(41);
    expect(star).toBe(328);
    expect(price("boots-1")).toBe(5);
    expect(price("costume-8")).toBe(96);
  });

  it("rolls an unowned item, then coins when the wardrobe is full", () => {
    const first = rollChest(1, [], () => 0);
    expect(first).toEqual({ itemId: "boots-1" });
    const owned = SLOTS.map((slot) => itemId(slot, 1));
    expect(rollChest(1, owned, () => 0)).toEqual({ coins: 10 });
    const ironOwned = SLOTS.map((slot) => itemId(slot, 3));
    const fallback = rollChest(3, ironOwned, () => 0);
    expect(fallback).toEqual({ itemId: "boots-2" });
  });

  it("bounds every seeded board", () => {
    for (const level of [1, 2, 5, 10, 12]) {
      const cap = maxCoinsForLevel(level);
      for (let seed = 1; seed <= 25; seed++) {
        const board = createBoard(level, mulberry32(seed));
        const scale = tierForLevel(level);
        const piles = board.tiles
          .filter((tile) => tile.kind === "coins")
          .reduce((sum, tile) => sum + tile.coins, 0);
        const mines = board.tiles.filter((tile) => tile.kind === "mine").length * scale;
        const chests =
          board.tiles.filter((tile) => tile.kind === "chest").length * 10 * scale;
        const haul = piles + mines + 10 * scale + chests;
        expect(haul).toBeLessThanOrEqual(cap);
        expect(board.cols).toBeLessThanOrEqual(5);
        expect(board.tiles.filter((tile) => tile.kind === "mine")).toHaveLength(
          boardSpec(level).mines,
        );
      }
    }
  });
});
