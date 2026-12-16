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
      expect(["2026-12-14", "2026-12-15", "2026-12-16"]).toContain(fact.lastVerified);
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

  it("puts the figures inside any try-it that used to point at an earlier step", () => {
    const refers = /\b(the scenario|the example|that same entry|shown above|payment above|as shown)\b/i;
    for (const lesson of lessons) {
      expect(lesson.exercise.prompt, lesson.id).not.toMatch(refers);
      if ("facts" in lesson.exercise && lesson.exercise.facts) {
        expect(lesson.exercise.facts.length, lesson.id).toBeGreaterThan(0);
        for (const fact of lesson.exercise.facts) {
          expect(fact.value, lesson.id).toMatch(/AED/);
        }
      }
      for (const question of lesson.quiz) {
        if (refers.test(question.prompt)) {
          expect(question.prompt, lesson.id).toMatch(/AED\s*[\d,]+/);
        }
      }
    }
    const withFacts = ["m03-debits-credits", "m07-return-boxes", "m09-landed-cost"];
    for (const id of withFacts) {
      const lesson = lessons.find((item) => item.id === id);
      expect(lesson && "facts" in lesson.exercise && lesson.exercise.facts?.length, id).toBeGreaterThan(0);
    }
    const vat = lessons.find((lesson) => lesson.id === "m07-return-boxes");
    expect(vat?.exercise.type).toBe("numeric");
    if (vat?.exercise.type === "numeric") {
      expect(vat.exercise.facts?.some((fact) => fact.value.includes("7,000"))).toBe(false);
      expect(vat.exercise.facts?.map((fact) => fact.label)).toEqual([
        "Sales in Dubai (5% VAT)",
        "Sales in Ras Al Khaimah (5% VAT)",
        "VAT due on imported services (reverse charge)",
        "VAT on business expenses you can claim back",
        "Reverse-charge VAT claimed back",
      ]);
    }
    expect(readFileSync("components/lesson/LessonView.tsx", "utf8")).toContain('placeholder="Enter amount in AED"');
    expect(readFileSync("components/lesson/LessonView.tsx", "utf8")).not.toContain('placeholder="90,000"');
  });

  it("keeps VAT 201 numbers in the filing note and the glossary", () => {
    const boxNumber = /\bbox\s*\d+/i;
    for (const lesson of lessons) {
      expect(JSON.stringify(lesson), lesson.id).not.toMatch(boxNumber);
    }
    for (const fact of facts) {
      expect(`${fact.title} ${fact.statement}`, fact.id).not.toMatch(boxNumber);
    }
    for (const course of modules) {
      expect(`${course.summary} ${course.outcomes.join(" ")}`, course.id).not.toMatch(boxNumber);
    }
    const practice = readFileSync("components/vat/EmaraTaxPractice.tsx", "utf8");
    expect(practice).not.toMatch(boxNumber);
    const note = readFileSync("components/lesson/VatReturnFilingNote.tsx", "utf8");
    expect(note).toContain("When you file your VAT return");
    expect(note).toContain("to be verified");
    const vat201 = terms.find((term) => term.term === "VAT 201");
    expect(vat201?.definition).toMatch(/box 1/i);
    expect(vat201?.definition).toMatch(/box 14/i);
    expect(vat201?.definition.toLowerCase()).toContain("sales in dubai");
    expect(vat201?.definition.toLowerCase()).toContain("net vat payable");
    const filing = readFileSync("lib/vat/filing-note.ts", "utf8");
    expect(filing).toContain("Sales in Dubai (5% VAT)");
    expect(filing).toContain('box: "14"');
    expect(filing).toContain("tax.gov.ae");
  });
});
