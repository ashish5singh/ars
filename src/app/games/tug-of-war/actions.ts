"use server";

import { TUG_OF_WAR_SLUG } from "@/games/registry";
import { getDb } from "@/lib/db";
import { getPlayer } from "@/lib/db/players";
import { bestStarsByLevel, recordLevelResult, type GameProgress } from "@/lib/db/progress";
import { getPlayerId } from "@/lib/session";

export type SavedRound =
  | { ok: true; progress: GameProgress; bestStars: Record<string, number> }
  | { ok: false; error: string };

export async function saveLevelResult(input: {
  level: number;
  won: boolean;
  correct: number;
  wrong: number;
  timeouts: number;
}): Promise<SavedRound> {
  const id = await getPlayerId();
  if (id == null) return { ok: false, error: "Pick a player first." };
  const player = getPlayer(getDb(), id);
  if (!player) return { ok: false, error: "Pick a player first." };

  try {
    const progress = recordLevelResult(getDb(), {
      playerId: id,
      gameSlug: TUG_OF_WAR_SLUG,
      level: input.level,
      won: input.won,
      correct: input.correct,
      wrong: input.wrong,
      timeouts: input.timeouts,
    });
    return {
      ok: true,
      progress,
      bestStars: bestStarsByLevel(getDb(), id, TUG_OF_WAR_SLUG),
    };
  } catch (error) {
    if (error instanceof Error && /locked|Bad /.test(error.message)) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "Couldn't save that round." };
  }
}
