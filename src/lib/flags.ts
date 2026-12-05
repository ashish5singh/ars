export type GameFlags = {
  tugTimer: boolean;
  tugTimerSeconds: number;
};

function readEnv(name: string): string | undefined {
  return process.env[name];
}

export function getFlags(): GameFlags {
  // Computed lookup so Next does not inline the value at build time.
  const raw = readEnv("FEATURE_TUG_TIMER");
  const tugTimer = !(raw === "false" || raw === "0");
  const parsed = Number(readEnv("TUG_TIMER_SECONDS") ?? "15");
  const tugTimerSeconds =
    Number.isFinite(parsed) && parsed >= 1 && parsed <= 180 ? Math.round(parsed) : 15;
  return { tugTimer, tugTimerSeconds };
}
