import { describe, expect, it } from "vitest";
import {
  WIN_SCORE,
  LOSE_SCORE,
  bandStart,
  gameReducer,
  generateQuestion,
  initialState,
  levelMax,
  mulberry32,
  sameQuestion,
  starsFor,
  type GameState,
  type Question,
  type Rng,
} from "./logic";

function scripted(values: number[]): Rng {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}

function typeAnswer(state: GameState, answer: number): GameState {
  let next = state;
  for (const digit of String(answer)) {
    next = gameReducer(next, { type: "digit", digit });
  }
  return gameReducer(next, { type: "submit" });
}

function wrongAnswer(state: GameState): GameState {
  const digit = state.question?.answer === 0 ? "1" : "0";
  const next = gameReducer(state, { type: "digit", digit });
  return gameReducer(next, { type: "submit" });
}

function play(outcomes: Array<"right" | "wrong" | "timeout">, seed = 5): GameState {
  const rng = mulberry32(seed);
  let question = generateQuestion(1, rng, null);
  let state = gameReducer(initialState(1), { type: "start", question });
  for (const outcome of outcomes) {
    if (outcome === "timeout") {
      state = gameReducer(state, { type: "timeout" });
    } else if (outcome === "wrong") {
      state = wrongAnswer(state);
    } else {
      state = typeAnswer(state, state.question?.answer ?? 0);
    }
    if (state.phase === "feedback") {
      question = generateQuestion(1, rng, state.question);
      state = gameReducer(state, { type: "continue", question });
    }
  }
  return state;
}

describe("level ranges", () => {
  it("uses 0 through 10N - 1", () => {
    expect(levelMax(1)).toBe(9);
    expect(levelMax(2)).toBe(19);
    expect(levelMax(5)).toBe(49);
    expect(levelMax(10)).toBe(99);
    expect(bandStart(2)).toBe(10);
    expect(bandStart(5)).toBe(40);
    expect(bandStart(10)).toBe(90);
  });

  it.each([1, 2, 5, 10])("keeps level %i operands inside the range", (level) => {
    const rng = mulberry32(level * 17);
    let prev: Question | null = null;
    for (let i = 0; i < 300; i++) {
      const question = generateQuestion(level, rng, prev);
      const max = levelMax(level);
      expect(question.a).toBeGreaterThanOrEqual(0);
      expect(question.b).toBeGreaterThanOrEqual(0);
      expect(question.a).toBeLessThanOrEqual(max);
      expect(question.b).toBeLessThanOrEqual(max);
      expect(question.answer).toBeGreaterThanOrEqual(0);
      if (question.op === "+") {
        expect(question.answer).toBe(question.a + question.b);
      } else {
        expect(question.a).toBeGreaterThanOrEqual(question.b);
        expect(question.answer).toBe(question.a - question.b);
      }
      expect(sameQuestion(question, prev)).toBe(false);
      prev = question;
    }
  });
});

describe("question mix", () => {
  it("splits addition and subtraction about evenly", () => {
    const rng = mulberry32(42);
    let minus = 0;
    let prev: Question | null = null;
    const total = 800;
    for (let i = 0; i < total; i++) {
      const question = generateQuestion(4, rng, prev);
      if (question.op === "-") minus += 1;
      prev = question;
    }
    expect(minus / total).toBeGreaterThan(0.4);
    expect(minus / total).toBeLessThan(0.6);
  });

  it("pulls level 2 and up into the new band", () => {
    const rng = mulberry32(99);
    let inBand = 0;
    let below = 0;
    const total = 500;
    let prev: Question | null = null;
    for (let i = 0; i < total; i++) {
      const question = generateQuestion(5, rng, prev);
      const low = bandStart(5);
      const hits = question.a >= low || question.b >= low;
      if (hits) inBand += 1;
      else below += 1;
      prev = question;
    }
    expect(inBand / total).toBeGreaterThan(0.65);
    expect(below).toBeGreaterThan(5);
  });

  it("forces a band operand when the roll asks for one", () => {
    const banded = generateQuestion(2, scripted([0.1, 0.1, 0.1, 0, 0]), null);
    expect(banded).toEqual({ a: 10, b: 0, op: "+", answer: 10 });

    const open = generateQuestion(2, scripted([0.1, 0.9, 0, 0]), null);
    expect(open).toEqual({ a: 0, b: 0, op: "+", answer: 0 });

    const minus = generateQuestion(2, scripted([0.6, 0.1, 0.1, 0, 0]), null);
    expect(minus.op).toBe("-");
    expect(minus.a).toBeGreaterThanOrEqual(minus.b);
    expect(minus.a >= 10 || minus.b >= 10).toBe(true);
    expect(minus.answer).toBe(minus.a - minus.b);
  });
});

describe("reducer", () => {
  it("wins at +10 and loses at -5", () => {
    const won = play(Array.from({ length: WIN_SCORE }, () => "right" as const));
    expect(won.phase).toBe("won");
    expect(won.score).toBe(WIN_SCORE);
    expect(won.stars).toBe(3);

    const nine = play(Array.from({ length: 9 }, () => "right" as const));
    expect(nine.phase).toBe("asking");
    expect(nine.score).toBe(9);

    const lost = play(Array.from({ length: 5 }, () => "wrong" as const));
    expect(lost.phase).toBe("lost");
    expect(lost.score).toBe(LOSE_SCORE);

    const four = play(Array.from({ length: 4 }, () => "wrong" as const));
    expect(four.phase).toBe("asking");
    expect(four.score).toBe(-4);
  });

  it("counts a timeout as one tug for the robots", () => {
    const state = play(["timeout"]);
    expect(state.score).toBe(-1);
    expect(state.timeouts).toBe(1);
    expect(state.phase).toBe("asking");
  });

  it("assigns stars from misses", () => {
    expect(starsFor(0, 0)).toBe(3);
    expect(starsFor(1, 0)).toBe(3);
    expect(starsFor(0, 1)).toBe(3);
    expect(starsFor(2, 0)).toBe(2);
    expect(starsFor(1, 2)).toBe(2);
    expect(starsFor(4, 0)).toBe(1);

    const oneMiss = play([
      "wrong",
      ...Array.from({ length: 11 }, () => "right" as const),
    ]);
    expect(oneMiss.phase).toBe("won");
    expect(oneMiss.stars).toBe(3);
    expect(oneMiss.wrong).toBe(1);

    const threeMiss = play([
      "wrong",
      "timeout",
      "wrong",
      ...Array.from({ length: 13 }, () => "right" as const),
    ]);
    expect(threeMiss.phase).toBe("won");
    expect(threeMiss.stars).toBe(2);

    const fourMiss = play([
      ...Array.from({ length: 4 }, () => "wrong" as const),
      ...Array.from({ length: 14 }, () => "right" as const),
    ]);
    expect(fourMiss.phase).toBe("won");
    expect(fourMiss.stars).toBe(1);
  });

  it("waits on a miss and only loses after continue", () => {
    const question = { a: 1, b: 1, op: "+" as const, answer: 2 };
    let state = gameReducer(initialState(1), { type: "start", question });
    state = gameReducer(state, { type: "digit", digit: "0" });
    state = gameReducer(state, { type: "submit" });
    expect(state.phase).toBe("feedback");
    expect(state.pendingEnd).toBeNull();
    expect(gameReducer(state, { type: "timeout" }).score).toBe(state.score);

    let dying = initialState(1);
    dying = gameReducer(dying, { type: "start", question });
    for (let miss = 0; miss < 5; miss++) {
      dying = gameReducer(dying, { type: "digit", digit: "0" });
      dying = gameReducer(dying, { type: "submit" });
      expect(dying.phase).toBe("feedback");
      if (miss < 4) {
        dying = gameReducer(dying, { type: "continue", question });
        expect(dying.phase).toBe("asking");
      }
    }
    expect(dying.pendingEnd).toBe("lost");
    expect(dying.phase).toBe("feedback");
    dying = gameReducer(dying, { type: "continue", question });
    expect(dying.phase).toBe("lost");
    expect(dying.score).toBe(LOSE_SCORE);
  });

  it("shows the true equation after a miss and ignores empty submits", () => {
    const rng = mulberry32(3);
    const question = generateQuestion(1, rng, null);
    let state = gameReducer(initialState(1), { type: "start", question });
    state = gameReducer(state, { type: "submit" });
    expect(state.score).toBe(0);
    state = gameReducer(state, { type: "digit", digit: question.answer === 0 ? "1" : "0" });
    state = gameReducer(state, { type: "submit" });
    expect(state.phase).toBe("feedback");
    expect(state.feedback?.kind).toBe("wrong");
    expect(state.feedback?.shown).toBe(
      `${question.a} ${question.op} ${question.b} = ${question.answer}`,
    );
    const frozen = gameReducer(state, { type: "timeout" });
    expect(frozen.score).toBe(state.score);
  });
});
