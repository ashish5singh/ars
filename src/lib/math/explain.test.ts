import { describe, expect, it } from "vitest";
import { explain } from "./explain";
import type { Question } from "./questions";

function question(a: number, op: Question["op"], b: number): Question {
  return { a, b, op, answer: op === "+" ? a + b : a - b };
}

function texts(a: number, op: Question["op"], b: number) {
  return explain(question(a, op, b), "11").steps.map((step) => step.text);
}

describe("explain", () => {
  it("counts small numbers and uses tens and ones for bigger ones", () => {
    expect(explain(question(7, "+", 5), "11").strategy).toBe("count");
    expect(explain(question(12, "-", 5), "6").strategy).toBe("count");
    expect(explain(question(34, "+", 25), "11").strategy).toBe("tens");
    expect(explain(question(42, "-", 15), "11").strategy).toBe("tens");
  });

  it("matches the pictured steps", () => {
    expect(texts(34, "+", 25)).toEqual([
      "4 ones + 5 ones = 9 ones",
      "3 tens + 2 tens = 5 tens",
      "5 tens and 9 ones = 59",
    ]);
    expect(texts(27, "+", 15)).toEqual([
      "7 ones + 5 ones = 12 ones → 1 ten and 2 ones",
      "2 tens + 1 ten + 1 ten = 4 tens",
      "4 tens and 2 ones = 42",
    ]);
    expect(texts(42, "-", 15)).toEqual([
      "2 ones can't take away 5 → break a ten → 12 − 5 = 7",
      "3 tens − 1 ten = 2 tens",
      "2 tens and 7 ones = 27",
    ]);
    expect(texts(67, "+", 58)).toEqual([
      "7 ones + 8 ones = 15 ones → 1 ten and 5 ones",
      "6 tens + 5 tens + 1 ten = 12 tens",
      "10 tens = 1 hundred",
      "1 hundred, 2 tens and 5 ones = 125",
    ]);
    expect(texts(12, "-", 5)).toContain("12 take away 5 leaves 7");
  });

  it("ends on the right answer", () => {
    for (const item of [
      question(7, "+", 5),
      question(12, "-", 5),
      question(34, "+", 25),
      question(27, "+", 15),
      question(42, "-", 15),
      question(67, "+", 58),
    ]) {
      const shown = explain(item, "0");
      expect(shown.steps.at(-1)?.text).toContain(String(item.answer));
      expect(shown.equation).toContain(String(item.answer));
    }
  });
});
