export interface CommonMistake {
  valueAed: number;
  hint: string;
}

export type NumericPhase = "hint" | "answer" | "correct";

export function parseAed(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/aed/gi, "")
    .replace(/dirhams?/gi, "")
    .replace(/د\.?\s*إ/g, "")
    .replace(/\s+/g, "")
    .replace(/,/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function amountsClose(value: number, target: number, tolerance: number): boolean {
  return Math.abs(value - target) <= tolerance;
}

export function reviewNumeric(input: {
  raw: string;
  answerAed: number;
  toleranceAed?: number;
  priorWrongAttempts: number;
  commonMistakes?: CommonMistake[];
}): { phase: NumericPhase; hint: string } {
  const tolerance = input.toleranceAed ?? 0.5;
  const value = parseAed(input.raw);
  if (value !== null && amountsClose(value, input.answerAed, tolerance)) {
    return { phase: "correct", hint: "" };
  }
  if (input.priorWrongAttempts >= 1) {
    return { phase: "answer", hint: "" };
  }
  if (value === null) {
    return { phase: "hint", hint: "Enter the figure as a number, such as 12,500 or AED 12,500. Then try again." };
  }
  const known = (input.commonMistakes ?? []).find((mistake) => amountsClose(value, mistake.valueAed, tolerance));
  if (known) return { phase: "hint", hint: known.hint };
  if (amountsClose(value, -input.answerAed, tolerance)) {
    return { phase: "hint", hint: "The sign is the other way around. Check whether this figure is added or subtracted, then try again." };
  }
  return { phase: "hint", hint: "That is not the figure this question asks for. Read the last sentence again, then try again." };
}
