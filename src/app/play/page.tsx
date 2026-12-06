import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { PageFallback } from "@/components/PageFallback";
import { requirePlayer } from "@/lib/current-player";
import { playPath } from "@/lib/paths";

export default function PlayRedirectPage() {
  return (
    <Suspense fallback={<PageFallback label="Opening the game bay…" />}>
      <SendToPlayer />
    </Suspense>
  );
}

async function SendToPlayer(): Promise<ReactNode> {
  const player = await requirePlayer();
  redirect(playPath(player.id));
  return null;
}
