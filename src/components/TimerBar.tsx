export function TimerBar({
  fuel,
  seconds,
  icon = "🚀",
}: {
  fuel: number;
  seconds: number;
  icon?: string;
}) {
  const left = Math.max(0, Math.ceil(fuel * seconds));
  const width = Math.max(0, Math.min(100, fuel * 100));
  return (
    <div
      data-testid="timer-bar"
      role="timer"
      aria-label={`${left} seconds left`}
      className="mx-auto h-10 w-full max-w-md rounded-full bg-black/40 p-1.5 ring-1 ring-white/15"
    >
      <div
        className="relative h-full rounded-full bg-gradient-to-r from-[#ff6b35] to-[#ffc857]"
        style={{ width: `${width}%` }}
      >
        <span className="absolute top-1/2 -right-1 -translate-y-1/2 text-xl" aria-hidden>
          {icon}
        </span>
      </div>
    </div>
  );
}
