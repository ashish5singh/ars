import { Suspense } from "react";
import { TugOfWarGame } from "@/games/tug-of-war/TugOfWarGame";
import { TUG_OF_WAR_SLUG } from "@/games/registry";
import { PageFallback } from "@/components/PageFallback";
import { requireRoutePlayer } from "@/lib/current-player";
import { getDb } from "@/lib/db";
import { bestStarsByLevel, getProgress } from "@/lib/db/progress";
import { getFlags } from "@/lib/flags";
import { gamePath } from "@/lib/paths";

export const metadata = {
  title: "Robot Tug of War · ARS Games",
};

export default function TugOfWarPage({ params }: { params: Promise<{ playerId: string }> }) {
  return (
    <Suspense fallback={<PageFallback label="Suiting up…" />}>
      <TugScreen params={params} />
    </Suspense>
  );
}

async function TugScreen({ params }: { params: Promise<{ playerId: string }> }) {
  const { playerId } = await params;
  const player = await requireRoutePlayer(playerId, (id) => gamePath(id, TUG_OF_WAR_SLUG));
  const db = getDb();
  return (
    <TugOfWarGame
      key={player.id}
      player={{ id: player.id, username: player.username, avatar: player.avatar }}
      progress={getProgress(db, player.id, TUG_OF_WAR_SLUG)}
      bestStars={bestStarsByLevel(db, player.id, TUG_OF_WAR_SLUG)}
      flags={getFlags()}
    />
  );
}
