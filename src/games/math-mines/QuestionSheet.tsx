"use client";

import { EquationCard } from "@/components/EquationCard";
import { Keypad } from "@/components/Keypad";
import { SolutionExplainer } from "@/components/SolutionExplainer";
import { TimerBar } from "@/components/TimerBar";
import type { Explanation } from "@/lib/math/explain";
import type { Question } from "@/lib/math/questions";
import type { Feedback } from "@/games/tug-of-war/logic";

export function QuestionSheet({
  question,
  typed,
  feedback,
  explaining,
  explanation,
  showTimer,
  fuel,
  seconds,
  onDigit,
  onBackspace,
  onSubmit,
  onDone,
}: {
  question: Question;
  typed: string;
  feedback: Feedback | null;
  explaining: boolean;
  explanation: Explanation | null;
  showTimer: boolean;
  fuel: number;
  seconds: number;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onDone: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#1c120c]/70 px-3 py-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mine question"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-[2rem] bg-[#2a211c] p-4 ring-1 ring-[#f6d7a7]/40"
      >
        {explaining && explanation ? (
          <SolutionExplainer explanation={explanation} onDone={onDone} />
        ) : (
          <div className="flex flex-col gap-3">
            <EquationCard
              question={question}
              typed={typed}
              feedback={feedback}
              timeoutLabel="The rune fizzled!"
            />
            {showTimer ? <TimerBar fuel={fuel} seconds={seconds} icon="🔥" /> : null}
            <Keypad
              disabled={false}
              onDigit={onDigit}
              onBackspace={onBackspace}
              onSubmit={onSubmit}
            />
          </div>
        )}
      </div>
    </div>
  );
}
