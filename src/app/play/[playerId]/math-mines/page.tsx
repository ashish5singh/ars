import { Suspense } from "react";
import { PageFallback } from "@/components/PageFallback";
import { MathMinesGame } from "@/games/math-mines/MathMinesGame";
import { MATH_MINES_SLUG } from "@/games/registry";
import { requireRoutePlayer } from "@/lib/current-player";
import { getDb } from "@/lib/db";
import { bestStarsByLevel, getProgress } from "@/lib/db/progress";
import { getWarrior } from "@/lib/db/warrior";
import { getFlags } from "@/lib/flags";
import { gamePath } from "@/lib/paths";

export const metadata = {
  title: "Math Mines · ARS Games",
};

export default function MathMinesPage({ params }: { params: Promise<{ playerId: string }> }) {
  return (
    <Suspense fallback={<PageFallback label="Lighting the torches…" />}>
      <MinesScreen params={params} />
    </Suspense>
  );
}

async function MinesScreen({ params }: { params: Promise<{ playerId: string }> }) {
  const { playerId } = await params;
  const player = await requireRoutePlayer(playerId, (id) => gamePath(id, MATH_MINES_SLUG));
  const db = getDb();
  return (
    <MathMinesGame
      key={player.id}
      player={{ id: player.id, username: player.username, avatar: player.avatar }}
      progress={getProgress(db, player.id, MATH_MINES_SLUG)}
      bestStars={bestStarsByLevel(db, player.id, MATH_MINES_SLUG)}
      warrior={getWarrior(db, player.id, MATH_MINES_SLUG)}
      flags={getFlags()}
    />
  );
}
