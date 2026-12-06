"use client";

import { motion, useReducedMotion } from "motion/react";
import type { Feedback } from "@/games/tug-of-war/logic";
import type { Question } from "@/lib/math/questions";

export function EquationCard({
  question,
  typed,
  feedback,
  timeoutLabel = "Robots tugged!",
}: {
  question: Question;
  typed: string;
  feedback: Feedback | null;
  timeoutLabel?: string;
}) {
  const reduced = useReducedMotion();
  const symbol = question.op === "-" ? "−" : "+";
  const blank = typed === "" ? "?" : typed;
  const wobble = Boolean(feedback && feedback.kind !== "correct");
  const shown = feedback?.shown.replaceAll("-", "−");

  return (
    <motion.div
      data-testid="equation"
      data-a={question.a}
      data-b={question.b}
      data-op={question.op}
      animate={wobble && !reduced ? { x: [0, -12, 12, -7, 7, 0] } : { x: 0 }}
      transition={{ duration: 0.45 }}
      className="text-center"
    >
      <p
        className="tug-equation font-bold leading-none tracking-tight"
        style={{ fontSize: "clamp(3rem, 10vw, 7rem)" }}
      >
        <span>{question.a}</span> <span className="text-[#ffc857]">{symbol}</span>{" "}
        <span>{question.b}</span> <span className="text-white/70">=</span>{" "}
        <span className="inline-block min-w-[1.15em] border-b-[6px] border-[#ffc857] px-1">
          {blank}
        </span>
      </p>
      <div className="tug-feedback mt-1 min-h-8 sm:mt-2 sm:min-h-12" aria-live="polite">
        {feedback?.kind === "correct" ? (
          <p className="text-3xl font-bold text-[#3ddc97]">
            <span aria-hidden>✦ </span>
            {feedback.praise}
            <span aria-hidden> ✦</span>
          </p>
        ) : null}
        {feedback && feedback.kind !== "correct" ? (
          <p className="text-2xl font-bold text-[#ffd2d2] sm:text-3xl">
            {feedback.kind === "timeout" ? `${timeoutLabel} ` : ""}
            {shown}
          </p>
        ) : null}
      </div>
    </motion.div>
  );
}
