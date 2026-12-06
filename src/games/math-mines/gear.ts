export const SLOTS = ["boots", "helmet", "sword", "armour", "costume"] as const;

export type Slot = (typeof SLOTS)[number];

export const TIERS = [
  { tier: 1, name: "Wooden", unlock: 1, color: "#e8a317", light: "#ffe08a", dark: "#8a4b08" },
  { tier: 2, name: "Bronze", unlock: 2, color: "#e36a1f", light: "#ffc08a", dark: "#8a3412" },
  { tier: 3, name: "Iron", unlock: 3, color: "#5d6d82", light: "#c5d0de", dark: "#243040" },
  { tier: 4, name: "Silver", unlock: 4, color: "#e7eef8", light: "#ffffff", dark: "#6e7d92" },
  { tier: 5, name: "Gold", unlock: 6, color: "#f5c400", light: "#fff4b0", dark: "#a16207" },
  { tier: 6, name: "Crystal", unlock: 8, color: "#22d3ee", light: "#ecfeff", dark: "#0e7490" },
  { tier: 7, name: "Dragon", unlock: 10, color: "#fb2d5d", light: "#ffe4ec", dark: "#9f1239" },
  { tier: 8, name: "Star", unlock: 12, color: "#a78bfa", light: "#f5f3ff", dark: "#5b21b6" },
] as const;

const SLOT_BASE: Record<Slot, number> = {
  boots: 5,
  helmet: 6,
  sword: 8,
  armour: 10,
  costume: 12,
};

export function tierForLevel(level: number): number {
  let tier = 1;
  for (const row of TIERS) {
    if (level >= row.unlock) tier = row.tier;
  }
  return tier;
}

export function tierName(tier: number): string {
  return TIERS.find((row) => row.tier === tier)?.name ?? "Wooden";
}

export function tierColor(tier: number): string {
  return TIERS.find((row) => row.tier === tier)?.color ?? "#e8a317";
}

export function tierPaint(tier: number): { main: string; light: string; dark: string } {
  const row = TIERS.find((item) => item.tier === tier);
  if (!row) return { main: "#e8a317", light: "#ffe08a", dark: "#8a4b08" };
  return { main: row.color, light: row.light, dark: row.dark };
}

export function unlockLevel(tier: number): number {
  return TIERS.find((row) => row.tier === tier)?.unlock ?? 99;
}

export function itemId(slot: Slot, tier: number): string {
  return `${slot}-${tier}`;
}

export function parseItem(id: string): { slot: Slot; tier: number } | null {
  const split = id.split("-");
  if (split.length !== 2) return null;
  const [slot, raw] = split;
  if (!SLOTS.includes(slot as Slot)) return null;
  const tier = Number(raw);
  if (!TIERS.some((row) => row.tier === tier)) return null;
  return { slot: slot as Slot, tier };
}

export function price(id: string): number {
  const item = parseItem(id);
  if (!item) throw new Error("Bad item");
  return SLOT_BASE[item.slot] * item.tier;
}

export function boardSpec(level: number): {
  cols: number;
  rows: number;
  mines: number;
  chests: number;
} {
  let cols = 4;
  let rows = 4;
  if (level >= 10) {
    cols = 5;
    rows = 6;
  } else if (level >= 6) {
    cols = 5;
    rows = 5;
  } else if (level >= 3) {
    cols = 5;
    rows = 4;
  }
  const tiles = cols * rows;
  return {
    cols,
    rows,
    mines: Math.min(level + 5, Math.floor(tiles / 2)),
    chests: level >= 6 ? 2 : 1,
  };
}

export function coinTileCount(level: number): number {
  const spec = boardSpec(level);
  const rest = spec.cols * spec.rows - spec.mines - spec.chests;
  return Math.round((rest * 2) / 3);
}

export function maxCoinsForLevel(level: number): number {
  const spec = boardSpec(level);
  const scale = tierForLevel(level);
  return (coinTileCount(level) * 3 + spec.mines + 5 + 5 + spec.chests * 10) * scale;
}

export type ChestRoll = { itemId: string } | { coins: number };

export function rollChest(level: number, owned: readonly string[], rng: () => number): ChestRoll {
  const have = new Set(owned);
  const top = tierForLevel(level);
  for (let tier = top; tier >= 1; tier--) {
    const open = SLOTS.filter((slot) => !have.has(itemId(slot, tier)));
    if (open.length === 0) continue;
    const slot = open[Math.floor(rng() * open.length)] ?? open[0];
    return { itemId: itemId(slot, tier) };
  }
  return { coins: 10 * tierForLevel(level) };
}
