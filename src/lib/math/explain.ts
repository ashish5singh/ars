import type { Question } from "@/lib/math/questions";

export type Strategy = "count" | "tens";

export type DotGroup = {
  count: number;
  color: "gold" | "mint";
  crossed: number;
};

export type BlockRow = {
  label: string;
  tens: number;
  ones: number;
};

export type ExplainStep = {
  text: string;
  dots?: DotGroup[];
  blocks?: BlockRow[];
};

export type Explanation = {
  strategy: Strategy;
  youSaid: string;
  equation: string;
  a: number;
  b: number;
  op: Question["op"];
  answer: number;
  steps: ExplainStep[];
};

function equation(question: Question): string {
  const symbol = question.op === "-" ? "−" : "+";
  return `${question.a} ${symbol} ${question.b} = ${question.answer}`;
}

function countFrames(total: number, color: DotGroup["color"], crossed = 0): DotGroup[] {
  const groups: DotGroup[] = [];
  let left = total;
  let crossLeft = crossed;
  while (left > 0) {
    const count = Math.min(10, left);
    const crossedHere = Math.min(count, crossLeft);
    groups.push({ count, color, crossed: crossedHere });
    left -= count;
    crossLeft -= crossedHere;
  }
  return groups;
}

function countIt(question: Question, youSaid: string): Explanation {
  const steps: ExplainStep[] = [];
  if (question.op === "+") {
    const gold = countFrames(question.a, "gold");
    const mint = countFrames(question.b, "mint");
    steps.push({
      text: `Start with ${question.a}`,
      dots: gold,
    });
    steps.push({
      text: `${question.a} and ${question.b} make ${question.answer}`,
      dots: [...gold, ...mint],
    });
  } else {
    const dots = countFrames(question.a, "gold", question.b);
    steps.push({
      text: `Start with ${question.a}`,
      dots: countFrames(question.a, "gold"),
    });
    steps.push({
      text: `${question.a} take away ${question.b} leaves ${question.answer}`,
      dots,
    });
  }
  return {
    strategy: "count",
    youSaid,
    equation: equation(question),
    a: question.a,
    b: question.b,
    op: question.op,
    answer: question.answer,
    steps,
  };
}

function tensWord(count: number): string {
  return count === 1 ? "1 ten" : `${count} tens`;
}

function tensAndOnes(question: Question, youSaid: string): Explanation {
  const steps: ExplainStep[] = [];
  const aTens = Math.floor(question.a / 10);
  const aOnes = question.a % 10;
  const bTens = Math.floor(question.b / 10);
  const bOnes = question.b % 10;

  if (question.op === "+") {
    const onesSum = aOnes + bOnes;
    const carry = Math.floor(onesSum / 10);
    const ones = onesSum % 10;
    if (carry > 0) {
      steps.push({
        text: `${aOnes} ones + ${bOnes} ones = ${onesSum} ones → ${carry} ten and ${ones} ones`,
        blocks: [
          { label: "ones", tens: 0, ones: onesSum },
          { label: "bundle", tens: carry, ones },
        ],
      });
    } else {
      steps.push({
        text: `${aOnes} ones + ${bOnes} ones = ${ones} ones`,
        blocks: [{ label: "ones", tens: 0, ones }],
      });
    }

    let tens = aTens + bTens + carry;
    const tensText =
      carry > 0
        ? `${tensWord(aTens)} + ${tensWord(bTens)} + ${tensWord(carry)} = ${tensWord(tens)}`
        : `${tensWord(aTens)} + ${tensWord(bTens)} = ${tensWord(tens)}`;
    steps.push({
      text: tensText,
      blocks: [{ label: "tens", tens, ones: 0 }],
    });

    let hundreds = 0;
    if (tens >= 10) {
      steps.push({
        text: "10 tens = 1 hundred",
        blocks: [{ label: "hundred", tens: 10, ones: 0 }],
      });
      hundreds = Math.floor(tens / 10);
      tens = tens % 10;
    }

    const final = hundreds
      ? `${hundreds} hundred, ${tens} tens and ${ones} ones = ${question.answer}`
      : `${tens} tens and ${ones} ones = ${question.answer}`;
    steps.push({
      text: final,
      blocks: [{ label: "total", tens: hundreds * 10 + tens, ones }],
    });
  } else {
    let tens = aTens;
    let ones = aOnes;
    if (ones < bOnes) {
      steps.push({
        text: `${ones} ones can't take away ${bOnes} → break a ten → ${ones + 10} − ${bOnes} = ${ones + 10 - bOnes}`,
        blocks: [
          { label: "break", tens: Math.max(0, tens - 1), ones: ones + 10 },
        ],
      });
      tens -= 1;
      ones = ones + 10 - bOnes;
    } else {
      ones -= bOnes;
      steps.push({
        text: `${aOnes} ones − ${bOnes} ones = ${ones} ones`,
        blocks: [{ label: "ones", tens: 0, ones }],
      });
    }
    const tensLeft = tens - bTens;
    steps.push({
      text: `${tensWord(tens)} − ${tensWord(bTens)} = ${tensWord(tensLeft)}`,
      blocks: [{ label: "tens", tens: tensLeft, ones: 0 }],
    });
    steps.push({
      text: `${tensLeft} tens and ${ones} ones = ${question.answer}`,
      blocks: [{ label: "total", tens: tensLeft, ones }],
    });
  }

  return {
    strategy: "tens",
    youSaid,
    equation: equation(question),
    a: question.a,
    b: question.b,
    op: question.op,
    answer: question.answer,
    steps,
  };
}

function usesCount(question: Question): boolean {
  if (question.answer > 20) return false;
  if (question.op === "+") return question.a <= 10 && question.b <= 10;
  return question.a <= 20 && question.b <= 10;
}

export function explain(question: Question, typed: string): Explanation {
  return usesCount(question)
    ? countIt(question, typed)
    : tensAndOnes(question, typed);
}
