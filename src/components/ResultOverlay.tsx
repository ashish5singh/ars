"use client";

import { useEffect, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { BigButton } from "@/components/BigButton";

export function ResultOverlay({
  kind,
  level,
  stars,
  winTitle,
  winDetail,
  loseTitle,
  loseDetail,
  loseMark,
  onNext,
  onRetry,
  onMap,
  extra,
}: {
  kind: "won" | "lost";
  level: number;
  stars: number;
  winTitle: string;
  winDetail: string;
  loseTitle: string;
  loseDetail: string;
  loseMark: string;
  onNext: () => void;
  onRetry: () => void;
  onMap: () => void;
  extra?: ReactNode;
}) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (kind !== "won" || reduced) return;
    let cancelled = false;
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      void confetti({
        particleCount: 130,
        spread: 78,
        origin: { y: 0.62 },
        colors: ["#ffc857", "#3ddc97", "#ff6b6b", "#7c5cff", "#ffffff"],
      });
    });
    return () => {
      cancelled = true;
    };
  }, [kind, reduced, level]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#04070f]/75 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        data-testid={kind === "won" ? "win-overlay" : "lose-overlay"}
        className="w-full max-w-lg rounded-[2rem] bg-[#122844] p-6 text-center ring-1 ring-white/15"
      >
        {kind === "won" ? (
          <>
            <div className="flex justify-center gap-2 text-6xl" aria-label={`${stars} of 3 stars`}>
              {[1, 2, 3].map((star) => (
                <motion.span
                  key={star}
                  initial={reduced ? false : { y: -28, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: reduced ? 0 : star * 0.12 }}
                  className={star <= stars ? "text-[#ffc857]" : "text-white/20"}
                >
                  ★
                </motion.span>
              ))}
            </div>
            <h2 id="result-title" className="mt-3 text-4xl font-bold">
              {winTitle}
            </h2>
            <p className="mt-2 text-xl text-white/85">{winDetail}</p>
            <div className="mt-6 flex flex-col gap-3">
              <BigButton onClick={onNext}>Next level</BigButton>
              {extra}
              <BigButton tone="ghost" onClick={onMap}>
                All levels
              </BigButton>
            </div>
          </>
        ) : (
          <>
            <p className="text-5xl" aria-hidden>
              {loseMark}
            </p>
            <h2 id="result-title" className="mt-2 text-4xl font-bold">
              {loseTitle}
            </h2>
            <p className="mt-3 text-xl text-white/85">{loseDetail}</p>
            <div className="mt-6 flex flex-col gap-3">
              <BigButton onClick={onRetry}>Try again</BigButton>
              {extra}
              <BigButton tone="ghost" onClick={onMap}>
                All levels
              </BigButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
