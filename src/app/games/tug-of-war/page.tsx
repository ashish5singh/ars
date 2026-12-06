import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { TUG_OF_WAR_SLUG } from "@/games/registry";
import { PageFallback } from "@/components/PageFallback";
import { requirePlayer } from "@/lib/current-player";
import { gamePath } from "@/lib/paths";

export default function TugRedirectPage() {
  return (
    <Suspense fallback={<PageFallback label="Suiting up…" />}>
      <SendToPlayer />
    </Suspense>
  );
}

async function SendToPlayer(): Promise<ReactNode> {
  const player = await requirePlayer();
  redirect(gamePath(player.id, TUG_OF_WAR_SLUG));
  return null;
}
