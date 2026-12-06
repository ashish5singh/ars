"use client";

import { motion, useReducedMotion } from "motion/react";
import type { Tile } from "@/games/math-mines/logic";

function face(tile: Tile): string {
  if (!tile.revealed && !tile.cracked) return "";
  if (tile.kind === "mine" && tile.defused) return "✳️";
  if (tile.kind === "mine") return "💣";
  if (tile.kind === "coins") return "🪙";
  if (tile.kind === "chest") return "🎁";
  return "·";
}

export function Board({
  cols,
  tiles,
  locked,
  onOpen,
}: {
  cols: number;
  tiles: Tile[];
  locked: boolean;
  onOpen: (index: number) => void;
}) {
  const reduced = useReducedMotion();
  return (
    <div
      data-testid="mines-board"
      className="mx-auto grid w-full max-w-xl gap-2 rounded-[1.6rem] bg-[#3a2a22] p-3 ring-1 ring-[#f6d7a7]/30"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(4rem, 1fr))` }}
    >
      {tiles.map((tile) => {
        const open = tile.revealed || tile.cracked;
        const tappable = !locked && !(tile.revealed && (tile.kind !== "mine" || tile.defused));
        return (
          <motion.button
            key={tile.index}
            type="button"
            data-index={tile.index}
            data-kind={open ? tile.kind : "hidden"}
            data-defused={tile.defused ? "1" : "0"}
            disabled={!tappable}
            onClick={() => onOpen(tile.index)}
            animate={reduced ? undefined : { rotateY: open ? 180 : 0 }}
            transition={{ duration: 0.35 }}
            className={`relative flex min-h-16 min-w-16 aspect-square items-center justify-center rounded-xl text-3xl font-bold shadow-[0_4px_0_#1c120c] disabled:opacity-90 ${
              tile.defused
                ? "bg-[#14532d] text-[#bbf7d0]"
                : tile.cracked
                  ? "animate-pulse bg-[#7f1d1d] text-white"
                  : open
                    ? "bg-[#f6e7c1] text-[#3b2414]"
                    : "bg-[#6b5344] text-transparent"
            }`}
          >
            <span style={{ transform: open && !reduced ? "rotateY(180deg)" : undefined }}>{face(tile)}</span>
            {tile.cracked ? (
              <span className="pointer-events-none absolute inset-2 rounded-full bg-white/25 blur-sm" aria-hidden />
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}
