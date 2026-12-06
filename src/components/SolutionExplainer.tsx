"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { BigButton } from "@/components/BigButton";
import type { Explanation } from "@/lib/math/explain";

function ColumnSum({
  a,
  b,
  op,
  answer,
}: {
  a: number;
  b: number;
  op: Explanation["op"];
  answer: number;
}) {
  const symbol = op === "-" ? "−" : "+";
  const width = Math.max(String(a).length, String(b).length, String(answer).length);
  const places = (value: number) => String(value).padStart(width, " ").split("");
  const digits = (value: number, tone: string) =>
    places(value).map((digit, index) => (
      <span
        key={`${tone}-${index}`}
        className={`flex h-14 items-center justify-center text-5xl font-bold tabular-nums sm:h-16 sm:text-6xl ${tone}`}
      >
        {digit === " " ? "" : digit}
      </span>
    ));

  return (
    <div
      className="rounded-[1.6rem] bg-[#fff8ec] px-5 py-4 text-[#1c140c] shadow-[0_8px_0_#c4a574]"
      role="img"
      aria-label={`${a} ${symbol} ${b} equals ${answer}`}
      data-testid="column-sum"
    >
      <div
        className="mx-auto grid w-fit items-center"
        style={{ gridTemplateColumns: `2.4rem repeat(${width}, minmax(2.2rem, 2.8rem))` }}
      >
        <span />
        {digits(a, "")}
        <span className="flex h-14 items-center justify-center text-5xl font-bold text-[#c2410c] sm:h-16 sm:text-6xl">
          {symbol}
        </span>
        {digits(b, "")}
        <span className="col-span-full my-1 h-1 rounded-full bg-[#1c140c]" />
        <span />
        {digits(answer, "text-[#b45309]")}
      </div>
    </div>
  );
}

export function SolutionExplainer({
  explanation,
  onDone,
}: {
  explanation: Explanation;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();
  const total = explanation.steps.length;
  const [visible, setVisible] = useState(reduced ? total : 1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const started = performance.now();
    let stepTimer = 0;
    let gate = 0;
    const frame = window.requestAnimationFrame(() => {
      setVisible(reduced ? total : 1);
      setReady(false);
      if (!reduced) {
        stepTimer = window.setInterval(() => {
          setVisible((count) => Math.min(total, count + 1));
        }, 800);
      }
      gate = window.setInterval(() => {
        const elapsed = performance.now() - started;
        const stepsDone = Boolean(reduced) || elapsed >= Math.max(0, total - 1) * 800;
        if (elapsed >= 2500 && stepsDone) {
          setReady(true);
          window.clearInterval(gate);
        }
      }, 100);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(stepTimer);
      window.clearInterval(gate);
    };
  }, [explanation, reduced, total]);

  useEffect(() => {
    if (!ready) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, onDone]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 text-center" data-testid="explainer">
      <p className="text-xl text-white/75">You said {explanation.youSaid || "nothing"}</p>
      <ColumnSum a={explanation.a} b={explanation.b} op={explanation.op} answer={explanation.answer} />
      <ol className="flex w-full flex-col gap-2">
        {explanation.steps.slice(0, visible).map((step) => (
          <li key={step.text} className="text-lg font-bold text-white/90">
            {step.text}
          </li>
        ))}
      </ol>
      <BigButton data-testid="got-it" disabled={!ready} onClick={onDone}>
        Got it!
      </BigButton>
    </div>
  );
}
