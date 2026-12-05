"use client";

import { useSound } from "@/components/SoundProvider";

export function SoundToggle() {
  const { muted, toggle } = useSound();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={muted}
      aria-label={muted ? "Unmute sounds" : "Mute sounds"}
      className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full bg-white/10 text-2xl ring-1 ring-white/20 sm:min-h-14 sm:min-w-14"
    >
      {muted ? "🔇" : "🔊"}
    </button>
  );
}
