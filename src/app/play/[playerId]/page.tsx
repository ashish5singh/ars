import Link from "next/link";
import { Suspense } from "react";
import { switchPlayer } from "@/app/actions";
import { PageFallback } from "@/components/PageFallback";
import { PlayerBadge } from "@/components/PlayerBadge";
import { SoundToggle } from "@/components/SoundToggle";
import { MATH_MINES_SLUG, games } from "@/games/registry";
import { requireRoutePlayer } from "@/lib/current-player";
import { getDb } from "@/lib/db";
import { getProgress } from "@/lib/db/progress";
import { gamePath, playPath } from "@/lib/paths";

export const metadata = {
  title: "Pick a game · ARS Games",
};

export default function PlayPage({ params }: { params: Promise<{ playerId: string }> }) {
  return (
    <Suspense fallback={<PageFallback label="Opening the game bay…" />}>
      <PlayHub params={params} />
    </Suspense>
  );
}

async function PlayHub({ params }: { params: Promise<{ playerId: string }> }) {
  const { playerId } = await params;
  const player = await requireRoutePlayer(playerId, playPath);
  const db = getDb();
  const cards = games.map((game) => {
    const progress = getProgress(db, player.id, game.slug);
    return {
      ...game,
      currentLevel: progress.currentLevel,
      highestLevel: progress.highestLevel,
      coins: progress.coins,
    };
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <PlayerBadge username={player.username} avatar={player.avatar} />
        <div className="flex items-center gap-2">
          <SoundToggle />
          <form action={switchPlayer}>
            <button
              type="submit"
              className="min-h-14 rounded-full bg-white/10 px-4 text-lg font-bold ring-1 ring-white/15"
            >
              Not you?
            </button>
          </form>
        </div>
      </header>
      <div>
        <h1 className="text-5xl font-bold tracking-tight">Pick a game</h1>
        <p className="mt-3 text-xl text-white/80">Your place is saved on this tablet.</p>
      </div>
      <ul className="grid gap-4">
        {cards.map((game) => (
          <li key={game.slug}>
            <Link
              href={gamePath(player.id, game.slug)}
              className="flex min-h-40 flex-col justify-between rounded-[2rem] p-6 ring-1 ring-white/15"
              style={{ background: `linear-gradient(145deg, ${game.color}, #10233f 70%)` }}
            >
              <span className="text-4xl font-bold">{game.title}</span>
              <span className="mt-3 text-xl text-white/90">{game.blurb}</span>
              <span className="mt-4 text-lg font-bold text-[#ffc857]">
                Resume level {game.currentLevel}
                {game.highestLevel > 1 ? ` · unlocked through ${game.highestLevel}` : ""}
                {game.slug === MATH_MINES_SLUG ? ` · 🪙 ${game.coins}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
