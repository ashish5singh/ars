import type { ButtonHTMLAttributes } from "react";

const tones = {
  gold: "bg-[#ffc857] text-[#2a1c00] shadow-[0_6px_0_#b47b12]",
  mint: "bg-[#3ddc97] text-[#04281a] shadow-[0_6px_0_#14915f]",
  coral: "bg-[#ff6b6b] text-[#3b0a0a] shadow-[0_6px_0_#c13a3a]",
  ghost: "bg-white/10 text-white shadow-[0_6px_0_#0006] ring-1 ring-white/15",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof tones;
};

export function BigButton({
  tone = "gold",
  className = "",
  type = "button",
  children,
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-16 items-center justify-center rounded-[1.6rem] px-7 text-2xl font-bold touch-manipulation active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
