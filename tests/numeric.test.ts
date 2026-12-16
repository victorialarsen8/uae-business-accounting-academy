import { describe, expect, it } from "vitest";
import { lessons } from "@/lib/content/index";
import { parseAed, reviewNumeric } from "@/lib/learn/numeric";

describe("numeric try-it", () => {
  it("reads grouped, labelled and decimal dirham amounts", () => {
    expect(parseAed("90,000")).toBe(90000);
    expect(parseAed("AED 90,000")).toBe(90000);
    expect(parseAed("aed 90 000")).toBe(90000);
    expect(parseAed("90000.00")).toBe(90000);
    expect(parseAed("  90,000.00  ")).toBe(90000);
    expect(parseAed("not a number")).toBeNull();
  });

  it("hints when assets are entered for the equity question, and holds the answer back", () => {
    const equity = lessons.map((lesson) => lesson.exercise).find((exercise) => exercise.type === "numeric" && exercise.answerAed === 90000 && exercise.prompt.includes("equity"));
    expect(equity && equity.type === "numeric").toBe(true);
    if (!equity || equity.type !== "numeric") return;
    const first = reviewNumeric({ raw: "130000", answerAed: equity.answerAed, priorWrongAttempts: 0, commonMistakes: equity.commonMistakes });
    expect(first.phase).toBe("hint");
    expect(first.hint).toContain("total assets");
    expect(first.hint).not.toContain("90,000");
    const formatted = reviewNumeric({ raw: "AED 90,000", answerAed: equity.answerAed, priorWrongAttempts: 1, commonMistakes: equity.commonMistakes });
    expect(formatted.phase).toBe("correct");
    const second = reviewNumeric({ raw: "130,000", answerAed: equity.answerAed, priorWrongAttempts: 1, commonMistakes: equity.commonMistakes });
    expect(second.phase).toBe("answer");
  });

  it("gives every numeric try-it a mistake that is not the answer", () => {
    const numeric = lessons.map((lesson) => lesson.exercise).filter((exercise) => exercise.type === "numeric");
    expect(numeric.length).toBeGreaterThan(15);
    for (const exercise of numeric) {
      if (exercise.type !== "numeric") continue;
      expect(exercise.commonMistakes.length, exercise.prompt).toBeGreaterThan(0);
      for (const mistake of exercise.commonMistakes) {
        expect(Math.abs(mistake.valueAed - exercise.answerAed), exercise.prompt).toBeGreaterThan(exercise.toleranceAed ?? 0.5);
        expect(mistake.hint.toLowerCase()).toContain("try again");
      }
    }
  });
});
