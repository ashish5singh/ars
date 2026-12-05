import { Suspense } from "react";
import { choosePlayer } from "@/app/actions";
import { NewPlayerForm } from "@/components/NewPlayerForm";
import { PageFallback } from "@/components/PageFallback";
import { SoundToggle } from "@/components/SoundToggle";
import { avatarById } from "@/lib/avatars";
import { loadPlayers } from "@/lib/current-player";
import type { Player } from "@/lib/db/players";

export const metadata = {
  title: "Who's playing? · ARS Games",
};

export default function HomePage() {
  return (
    <Suspense fallback={<PageFallback label="Warming up the rockets…" />}>
      <PlayerPicker />
    </Suspense>
  );
}

async function PlayerPicker() {
  const players = await loadPlayers();
  return <Home players={players} />;
}

function Home({ players }: { players: Player[] }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <p className="text-lg font-bold tracking-wide text-[#ffc857]">ARS Games</p>
        <SoundToggle />
      </header>
      <div>
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">Who&apos;s playing?</h1>
        <p className="mt-3 max-w-xl text-xl text-white/80">
          Tap your name to jump back in, or make a new player. No password.
        </p>
      </div>
      {players.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {players.map((player) => {
            const animal = avatarById(player.avatar);
            return (
              <li key={player.id}>
                <form action={choosePlayer}>
                  <input type="hidden" name="id" value={player.id} />
                  <button
                    type="submit"
                    data-testid={`player-${player.id}`}
                    className="flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-[1.8rem] bg-white/10 px-3 py-4 text-center ring-1 ring-white/15 active:translate-y-1"
                  >
                    <span className="text-5xl" aria-hidden>
                      {animal.emoji}
                    </span>
                    <span className="text-2xl font-bold">{player.username}</span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-[1.6rem] bg-white/10 px-5 py-4 text-xl ring-1 ring-white/10">
          No players yet. You get to be first.
        </p>
      )}
      <section className="rounded-[2rem] bg-[#10233f]/80 p-5 ring-1 ring-white/10">
        <h2 className="text-3xl font-bold">New player</h2>
        <div className="mt-4">
          <NewPlayerForm />
        </div>
      </section>
    </main>
  );
}
