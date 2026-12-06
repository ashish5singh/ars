export type Op = "+" | "-";

export type Question = {
  a: number;
  b: number;
  op: Op;
  answer: number;
};

export type Rng = () => number;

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
