"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { playSound, primeAudio, type SoundKind } from "@/lib/sound";

const MUTE_EVENT = "ars-mute";

function subscribeMute(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(MUTE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(MUTE_EVENT, onChange);
  };
}

function muteSnapshot() {
  return window.localStorage.getItem("ars_muted") === "1";
}

function muteServerSnapshot() {
  return false;
}

type SoundApi = {
  muted: boolean;
  toggle: () => void;
  play: (kind: SoundKind) => void;
};

const SoundContext = createContext<SoundApi | null>(null);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const muted = useSyncExternalStore(subscribeMute, muteSnapshot, muteServerSnapshot);

  useEffect(() => {
    const unlock = () => primeAudio();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const toggle = useCallback(() => {
    const next = window.localStorage.getItem("ars_muted") !== "1";
    window.localStorage.setItem("ars_muted", next ? "1" : "0");
    window.dispatchEvent(new Event(MUTE_EVENT));
  }, []);

  const play = useCallback(
    (kind: SoundKind) => {
      playSound(kind, muted);
    },
    [muted],
  );

  const value = useMemo(() => ({ muted, toggle, play }), [muted, toggle, play]);

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound() {
  const value = useContext(SoundContext);
  if (!value) {
    throw new Error("useSound must be used within SoundProvider");
  }
  return value;
}
