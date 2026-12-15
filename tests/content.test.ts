import { describe, expect, it } from "vitest";
import { facts, lessons, lessonsInModule, modules } from "@/lib/content/index";

describe("regulatory facts", () => {
  it("gives every fact a source, dates and a scope", () => {
    expect(facts.length).toBeGreaterThan(20);
    for (const fact of facts) {
      expect(fact.sourceUrl.startsWith("https://"), fact.id).toBe(true);
      expect(fact.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(["2026-12-14", "2026-12-15"]).toContain(fact.lastVerified);
      expect(["Federal", "Emirate-specific", "Free zone"]).toContain(fact.scope);
      expect(["verified", "sources-differ", "to-be-verified"]).toContain(fact.status);
      expect(fact.statement.length).toBeGreaterThan(40);
    }
  });
});

describe("lessons", () => {
  it("covers every module with complete lessons and real fact links", () => {
    const ids = new Set(facts.map((fact) => fact.id));
    expect(modules).toHaveLength(13);
    expect(lessons.length).toBeGreaterThanOrEqual(36);
    for (const course of modules) {
      const items = lessonsInModule(course.id);
      expect(items.length, course.id).toBeGreaterThanOrEqual(3);
    }
    for (const lesson of lessons) {
      expect(["beginner", "intermediate", "advanced"]).toContain(lesson.difficulty);
      expect(lesson.plainEnglish.length).toBeGreaterThan(0);
      expect(lesson.steps.length).toBeGreaterThan(0);
      expect(lesson.mistakes.length).toBeGreaterThan(0);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(2);
      expect(lesson.takeaways.length).toBeGreaterThanOrEqual(3);
      expect(lesson.terminology.length).toBeGreaterThan(0);
      for (const factId of lesson.factIds) {
        expect(ids.has(factId), `${lesson.id} → ${factId}`).toBe(true);
      }
      for (const question of lesson.quiz) {
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.choices.length);
      }
    }
  });
});
