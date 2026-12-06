export function HudBar({
  lives,
  coins,
  minesLeft,
}: {
  lives: number;
  coins: number;
  minesLeft: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-xl font-bold" data-testid="mines-hud">
      <span data-testid="lives" className="rounded-full bg-black/30 px-3 py-1">
        {lives > 10 ? `❤️ ${lives}` : "❤️".repeat(Math.max(0, lives)) || "💔"}
      </span>
      <span data-testid="coins" className="rounded-full bg-black/30 px-3 py-1">
        🪙 {coins}
      </span>
      <span data-testid="mines-left" className="rounded-full bg-black/30 px-3 py-1">
        💣 {minesLeft}
      </span>
    </div>
  );
}
