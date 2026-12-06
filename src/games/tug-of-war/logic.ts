import type { Question } from "@/lib/math/questions";
import { starsFor } from "@/lib/stars";

export {
  bandStart,
  generateQuestion,
  levelMax,
  mulberry32,
  sameQuestion,
} from "@/lib/math/questions";
export type { Op, Question, Rng } from "@/lib/math/questions";
export { starsFor } from "@/lib/stars";

export const WIN_SCORE = 10;
export const LOSE_SCORE = -5;

export type Phase = "intro" | "asking" | "feedback" | "won" | "lost";

export type Feedback = {
  kind: "correct" | "wrong" | "timeout";
  shown: string;
  praise?: string;
  said?: string;
};

export type GameState = {
  level: number;
  score: number;
  phase: Phase;
  question: Question | null;
  typed: string;
  correct: number;
  wrong: number;
  timeouts: number;
  feedback: Feedback | null;
  stars: number;
  pendingEnd: "lost" | null;
};

export type GameAction =
  | { type: "start"; question: Question }
  | { type: "digit"; digit: string }
  | { type: "backspace" }
  | { type: "submit" }
  | { type: "timeout" }
  | { type: "continue"; question: Question };

export const PRAISE = [
  "Mega pull!",
  "Rocket brain!",
  "Super tug!",
  "Star power!",
  "Cosmic math!",
  "Nice yank!",
];

export function scoreLabel(score: number): string {
  if (score >= WIN_SCORE) return "You win!";
  if (score <= LOSE_SCORE) return "The robots win";
  if (score >= 0) {
    const shown = score > 0 ? `+${score}` : "0";
    return `${shown} · ${WIN_SCORE - score} more to win!`;
  }
  return `−${Math.abs(score)} · the robots are pulling!`;
}

export function initialState(level: number): GameState {
  return {
    level,
    score: 0,
    phase: "intro",
    question: null,
    typed: "",
    correct: 0,
    wrong: 0,
    timeouts: 0,
    feedback: null,
    stars: 0,
    pendingEnd: null,
  };
}

function shownEquation(question: Question): string {
  return `${question.a} ${question.op} ${question.b} = ${question.answer}`;
}

function finish(
  state: GameState,
  kind: Feedback["kind"],
  score: number,
  correct: number,
  wrong: number,
  timeouts: number,
): GameState {
  const question = state.question;
  if (!question) return state;
  const feedback: Feedback = {
    kind,
    shown: shownEquation(question),
    praise:
      kind === "correct"
        ? PRAISE[(question.a + question.b + question.answer) % PRAISE.length]
        : undefined,
    said: state.typed,
  };
  const next: GameState = {
    ...state,
    score,
    correct,
    wrong,
    timeouts,
    feedback,
    typed: kind === "correct" ? state.typed : String(question.answer),
    pendingEnd: null,
  };
  if (score >= WIN_SCORE) {
    return { ...next, phase: "won", stars: starsFor(wrong, timeouts) };
  }
  if (score <= LOSE_SCORE) {
    return { ...next, phase: "feedback", stars: 0, pendingEnd: "lost" };
  }
  return { ...next, phase: "feedback", stars: 0 };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start": {
      if (state.phase !== "intro") return state;
      return {
        ...state,
        phase: "asking",
        question: action.question,
        typed: "",
        feedback: null,
        pendingEnd: null,
      };
    }
    case "digit": {
      if (state.phase !== "asking") return state;
      if (!/^[0-9]$/.test(action.digit)) return state;
      if (state.typed.length >= 6) return state;
      const typed = state.typed === "0" ? action.digit : state.typed + action.digit;
      return { ...state, typed };
    }
    case "backspace": {
      if (state.phase !== "asking") return state;
      return { ...state, typed: state.typed.slice(0, -1) };
    }
    case "submit": {
      if (state.phase !== "asking" || !state.question || state.typed === "") {
        return state;
      }
      const value = Number(state.typed);
      const right = value === state.question.answer;
      return finish(
        state,
        right ? "correct" : "wrong",
        state.score + (right ? 1 : -1),
        state.correct + (right ? 1 : 0),
        state.wrong + (right ? 0 : 1),
        state.timeouts,
      );
    }
    case "timeout": {
      if (state.phase !== "asking" || !state.question) return state;
      return finish(
        state,
        "timeout",
        state.score - 1,
        state.correct,
        state.wrong,
        state.timeouts + 1,
      );
    }
    case "continue": {
      if (state.phase !== "feedback") return state;
      if (state.pendingEnd === "lost") {
        return { ...state, phase: "lost", stars: 0 };
      }
      return {
        ...state,
        phase: "asking",
        question: action.question,
        typed: "",
        feedback: null,
        pendingEnd: null,
      };
    }
    default:
      return state;
  }
}
