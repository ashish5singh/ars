export type GameFlags = {
  tugTimer: boolean;
  tugTimerSeconds: number;
  minesTimer: boolean;
  minesTimerSeconds: number;
  minesLives: number;
};

function readEnv(name: string): string | undefined {
  return process.env[name];
}

export function readBool(name: string, fallback: boolean): boolean {
  const raw = readEnv(name);
  if (raw === undefined || raw === "") return fallback;
  if (raw === "false" || raw === "0") return false;
  if (raw === "true" || raw === "1") return true;
  return fallback;
}

export function readInt(name: string, fallback: number, min: number, max: number): number {
  const raw = readEnv(name);
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  const rounded = Math.round(parsed);
  if (rounded < min || rounded > max) return fallback;
  return rounded;
}

export function getFlags(): GameFlags {
  return {
    tugTimer: readBool("FEATURE_TUG_TIMER", true),
    tugTimerSeconds: readInt("TUG_TIMER_SECONDS", 15, 1, 180),
    minesTimer: readBool("FEATURE_MINESWEEPER_TIMER", true),
    minesTimerSeconds: readInt("MINESWEEPER_TIMER_SECONDS", 15, 1, 180),
    minesLives: readInt("MINESWEEPER_LIVES_COUNT", 10, 1, 99),
  };
}
