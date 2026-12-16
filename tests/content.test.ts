import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { facts, lessons, lessonsInModule, modules, terms } from "@/lib/content/index";
import { firstBankAccountParagraph } from "@/components/lesson/BankStatementNote";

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
    const debits = lessons.find((lesson) => lesson.id === "m03-debits-credits");
    const capital = debits?.quiz.find((question) => question.prompt.includes("share capital"));
    expect(capital?.prompt).toBe("Shareholders pay AED 10,000 of share capital into the company's account. In the company's books, the bank account is:");
    expect(capital?.choices[capital.answer]).toBe("Debited");
    expect(capital?.why).toBe("Debited. Your bank account is an asset in your own books, and it went up. Share capital is credited.");
    expect(firstBankAccountParagraph(debits?.plainEnglish ?? [])).toBeGreaterThanOrEqual(0);
    expect(terms.some((term) => term.term === "Bank (account)")).toBe(true);
    const note = readFileSync("components/lesson/BankStatementNote.tsx", "utf8");
    expect(note).toContain("Why does my bank statement say credit?");
    expect(note).toContain("liability to the bank");
    expect(readFileSync("components/lesson/LessonView.tsx", "utf8")).toContain("m03-debits-credits");
    const forms = lessons.find((lesson) => lesson.id === "m02-legal-forms");
    expect(forms?.terminology.map((item) => item.term)).toEqual(expect.arrayContaining(["FZ-LLC", "FZE", "FZCO", "Branch"]));
    expect(forms?.plainEnglish.join(" ")).toContain("taxable person");
    expect(forms?.plainEnglish.join(" ")).toContain("to be verified");
    expect(forms?.visual.type).toBe("table");
    expect(forms?.quiz.some((question) => question.prompt.startsWith("An FZ-LLC") && question.choices[question.answer].includes("taxable person"))).toBe(true);
    const rent = lessons.find((lesson) => lesson.id === "m03-debits-credits");
    expect(rent?.quiz.some((question) => question.prompt.includes("AED 900") && question.choices[question.answer].includes("Input VAT"))).toBe(true);
    const vatNote = readFileSync("components/lesson/VatRecoveryNote.tsx", "utf8");
    expect(vatNote).toContain("AED 1,600");
    expect(vatNote).toContain("valid tax invoice");
    expect(vatNote).toContain("Residential rent");
    const revenue = lessons.find((lesson) => lesson.id === "m01-revenue-profit");
    expect(revenue?.terminology.find((item) => item.term === "Direct cost")?.definition).not.toContain("talent fee");
    expect(revenue?.whyItMatters).not.toContain("production");
    expect(terms.filter((term) => term.term === "Input VAT")).toHaveLength(1);
    expect(terms.filter((term) => term.term === "Output VAT")).toHaveLength(1);
  });
});
