export const WIN_SCORE = 10;
export const LOSE_SCORE = -5;

export type Op = "+" | "-";

export type Question = {
  a: number;
  b: number;
  op: Op;
  answer: number;
};

export type Rng = () => number;

export type Phase = "intro" | "asking" | "feedback" | "won" | "lost";

export type Feedback = {
  kind: "correct" | "wrong" | "timeout";
  shown: string;
  praise?: string;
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

export function levelMax(level: number): number {
  return 10 * level - 1;
}

export function bandStart(level: number): number {
  return 10 * (level - 1);
}

export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sameQuestion(a: Question | null, b: Question | null): boolean {
  if (!a || !b) return false;
  return a.a === b.a && a.b === b.b && a.op === b.op;
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function rollQuestion(level: number, rng: Rng): Question {
  const max = levelMax(level);
  const op: Op = rng() < 0.5 ? "+" : "-";
  const useBand = level >= 2 && rng() < 0.7;
  const low = bandStart(level);
  let a: number;
  let b: number;

  if (op === "+") {
    if (useBand) {
      if (rng() < 0.5) {
        a = randInt(rng, low, max);
        b = randInt(rng, 0, max);
      } else {
        a = randInt(rng, 0, max);
        b = randInt(rng, low, max);
      }
    } else {
      a = randInt(rng, 0, max);
      b = randInt(rng, 0, max);
    }
  } else if (useBand) {
    if (rng() < 0.5) {
      a = randInt(rng, low, max);
      b = randInt(rng, 0, a);
    } else {
      b = randInt(rng, low, max);
      a = randInt(rng, b, max);
    }
  } else {
    a = randInt(rng, 0, max);
    b = randInt(rng, 0, a);
  }

  return {
    a,
    b,
    op,
    answer: op === "+" ? a + b : a - b,
  };
}

export function generateQuestion(
  level: number,
  rng: Rng,
  prev: Question | null,
): Question {
  let question = rollQuestion(level, rng);
  for (let attempt = 0; attempt < 24 && sameQuestion(question, prev); attempt++) {
    question = rollQuestion(level, rng);
  }
  if (sameQuestion(question, prev)) {
    const max = levelMax(level);
    const a = question.a >= max ? 0 : question.a + 1;
    return { a, b: 0, op: "+", answer: a };
  }
  return question;
}

export function starsFor(wrong: number, timeouts: number): number {
  const misses = wrong + timeouts;
  if (misses <= 1) return 3;
  if (misses <= 3) return 2;
  return 1;
}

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
  };
  const next: GameState = {
    ...state,
    score,
    correct,
    wrong,
    timeouts,
    feedback,
    typed: kind === "correct" ? state.typed : String(question.answer),
  };
  if (score >= WIN_SCORE) {
    return { ...next, phase: "won", stars: starsFor(wrong, timeouts) };
  }
  if (score <= LOSE_SCORE) {
    return { ...next, phase: "lost", stars: 0 };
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
      return {
        ...state,
        phase: "asking",
        question: action.question,
        typed: "",
        feedback: null,
      };
    }
    default:
      return state;
  }
}
