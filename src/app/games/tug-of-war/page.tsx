import { Suspense } from "react";
import { TugOfWarGame } from "@/games/tug-of-war/TugOfWarGame";
import { TUG_OF_WAR_SLUG } from "@/games/registry";
import { PageFallback } from "@/components/PageFallback";
import { requirePlayer } from "@/lib/current-player";
import { getDb } from "@/lib/db";
import { bestStarsByLevel, getProgress } from "@/lib/db/progress";
import { getFlags } from "@/lib/flags";

export const metadata = {
  title: "Robot Tug of War · ARS Games",
};

export default function TugOfWarPage() {
  return (
    <Suspense fallback={<PageFallback label="Suiting up…" />}>
      <TugScreen />
    </Suspense>
  );
}

async function TugScreen() {
  const player = await requirePlayer();
  const db = getDb();
  return (
    <TugOfWarGame
      player={{ username: player.username, avatar: player.avatar }}
      progress={getProgress(db, player.id, TUG_OF_WAR_SLUG)}
      bestStars={bestStarsByLevel(db, player.id, TUG_OF_WAR_SLUG)}
      flags={getFlags()}
    />
  );
}
