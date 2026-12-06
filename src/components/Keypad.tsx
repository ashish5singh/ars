const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "delete", "0", "go"] as const;

export function Keypad({
  disabled,
  onDigit,
  onBackspace,
  onSubmit,
}: {
  disabled: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-3 gap-2 sm:gap-3">
      {KEYS.map((key) => {
        const go = key === "go";
        const del = key === "delete";
        const label = go ? "GO" : del ? "⌫" : key;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            aria-label={go ? "Go" : del ? "Delete" : key}
            onClick={() => {
              if (go) onSubmit();
              else if (del) onBackspace();
              else onDigit(key);
            }}
            className={`min-h-20 rounded-[1.4rem] text-4xl font-bold touch-manipulation active:translate-y-1 active:shadow-none disabled:opacity-40 ${
              go
                ? "bg-[#3ddc97] text-[#04281a] shadow-[0_6px_0_#14915f]"
                : del
                  ? "bg-[#ff6b6b] text-[#3b0a0a] shadow-[0_6px_0_#c13a3a]"
                  : "bg-white text-[#142033] shadow-[0_6px_0_#94a3b8]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
