import { BigButton } from "@/components/BigButton";

function StarRow({ filled, goldCard }: { filled: number; goldCard: boolean }) {
  return (
    <span aria-label={filled ? `${filled} of 3 stars` : "No stars yet"}>
      {[1, 2, 3].map((star) => (
        <span
          key={star}
          aria-hidden
          className={
            star <= filled
              ? goldCard
                ? "text-[#9a3412]"
                : "text-[#ffc857]"
              : goldCard
                ? "text-black/25"
                : "text-white/25"
          }
        >
          ★
        </span>
      ))}
    </span>
  );
}

export function LevelMap({
  title,
  blurb,
  subtitle,
  currentLevel,
  highestLevel,
  bestStars,
  onPlay,
}: {
  title: string;
  blurb: string;
  subtitle: (level: number) => string;
  currentLevel: number;
  highestLevel: number;
  bestStars: Record<string, number>;
  onPlay: (level: number) => void;
}) {
  const levels = Array.from({ length: highestLevel + 2 }, (_, index) => index + 1);

  return (
    <section data-testid="level-map" data-current={currentLevel} className="flex flex-col gap-5">
      <div>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-2 max-w-xl text-xl text-white/80">{blurb}</p>
      </div>
      <BigButton onClick={() => onPlay(currentLevel)} className="w-full sm:w-fit">
        Play level {currentLevel}
      </BigButton>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {levels.map((level) => {
          const unlocked = level <= highestLevel;
          const current = level === currentLevel;
          const stars = bestStars[String(level)] ?? 0;
          return (
            <li key={level}>
              <button
                type="button"
                disabled={!unlocked}
                data-level={level}
                onClick={() => onPlay(level)}
                className={`flex min-h-36 w-full flex-col items-start justify-between rounded-[1.5rem] p-4 text-left ring-1 disabled:opacity-50 ${
                  current
                    ? "bg-[#ffc857] text-[#2a1c00] ring-[#ffc857]"
                    : "bg-white/10 ring-white/15"
                }`}
              >
                <span className="text-sm font-bold tracking-wide uppercase">
                  {unlocked ? (current ? "Resume" : "Open") : "Locked"}
                </span>
                <span>
                  <span className="block text-2xl font-bold">Level {level}</span>
                  <span className="text-base font-semibold">{subtitle(level)}</span>
                </span>
                {unlocked ? (
                  <StarRow filled={stars} goldCard={current} />
                ) : (
                  <span aria-hidden>🔒</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
