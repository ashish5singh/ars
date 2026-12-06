"use server";

import { MATH_MINES_SLUG } from "@/games/registry";
import { getDb } from "@/lib/db";
import { getPlayer } from "@/lib/db/players";
import { bestStarsByLevel, getProgress, type GameProgress } from "@/lib/db/progress";
import { buyItem, recordMinesLevel, unequipItem, wearItem, type Warrior } from "@/lib/db/warrior";
import { describeRoundOwner } from "@/lib/paths";
import { getPlayerId } from "@/lib/session";

export type MinesSave =
  | { ok: true; progress: GameProgress; bestStars: Record<string, number>; warrior: Warrior }
  | { ok: false; error: string; stale?: boolean };

async function ownerOf(playerId: number) {
  const owner = describeRoundOwner(await getPlayerId(), playerId);
  if (!owner.ok) return owner;
  const player = getPlayer(getDb(), owner.playerId);
  if (!player) return { ok: false as const, error: "Pick a player first." };
  return owner;
}

function failed(error: unknown): MinesSave {
  if (error instanceof Error && /locked|Bad |enough coins|owned|gear/i.test(error.message)) {
    return { ok: false, error: error.message };
  }
  return { ok: false, error: "Couldn't save that." };
}

export async function saveMinesLevel(input: {
  playerId: number;
  level: number;
  outcome: "won" | "lost" | "left";
  correct: number;
  wrong: number;
  timeouts: number;
  coins: number;
  items: string[];
}): Promise<MinesSave> {
  const owner = await ownerOf(input.playerId);
  if (!owner.ok) return owner;
  try {
    const warrior = recordMinesLevel(getDb(), {
      playerId: owner.playerId,
      gameSlug: MATH_MINES_SLUG,
      level: input.level,
      outcome: input.outcome,
      correct: input.correct,
      wrong: input.wrong,
      timeouts: input.timeouts,
      coins: input.coins,
      items: input.items,
    });
    return {
      ok: true,
      progress: getProgress(getDb(), owner.playerId, MATH_MINES_SLUG),
      bestStars: bestStarsByLevel(getDb(), owner.playerId, MATH_MINES_SLUG),
      warrior,
    };
  } catch (error) {
    return failed(error);
  }
}

export async function buyGear(input: { playerId: number; itemId: string }): Promise<MinesSave> {
  const owner = await ownerOf(input.playerId);
  if (!owner.ok) return owner;
  try {
    const warrior = buyItem(getDb(), owner.playerId, MATH_MINES_SLUG, input.itemId);
    return {
      ok: true,
      progress: getProgress(getDb(), owner.playerId, MATH_MINES_SLUG),
      bestStars: bestStarsByLevel(getDb(), owner.playerId, MATH_MINES_SLUG),
      warrior,
    };
  } catch (error) {
    return failed(error);
  }
}

export async function unequipGear(input: { playerId: number; itemId: string }): Promise<MinesSave> {
  const owner = await ownerOf(input.playerId);
  if (!owner.ok) return owner;
  try {
    const warrior = unequipItem(getDb(), owner.playerId, MATH_MINES_SLUG, input.itemId);
    return {
      ok: true,
      progress: getProgress(getDb(), owner.playerId, MATH_MINES_SLUG),
      bestStars: bestStarsByLevel(getDb(), owner.playerId, MATH_MINES_SLUG),
      warrior,
    };
  } catch (error) {
    return failed(error);
  }
}

export async function wearGear(input: { playerId: number; itemId: string }): Promise<MinesSave> {
  const owner = await ownerOf(input.playerId);
  if (!owner.ok) return owner;
  try {
    const warrior = wearItem(getDb(), owner.playerId, MATH_MINES_SLUG, input.itemId);
    return {
      ok: true,
      progress: getProgress(getDb(), owner.playerId, MATH_MINES_SLUG),
      bestStars: bestStarsByLevel(getDb(), owner.playerId, MATH_MINES_SLUG),
      warrior,
    };
  } catch (error) {
    return failed(error);
  }
}
