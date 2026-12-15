import { lessons } from "@/lib/content/index";

export interface LearningPath {
  id: string;
  title: string;
  summary: string;
  lessonIds: string[];
}

const ownerIds = [
  "m01-what-accounting-is",
  "m01-revenue-profit",
  "m01-equation",
  "m01-cash-accrual",
  "m02-mainland-free-zone",
  "m03-debits-credits",
  "m04-tax-invoice",
  "m05-profit-and-loss",
  "m05-balance-sheet",
  "m05-cash-flow",
  "m06-what-vat-is",
  "m06-calculate-and-record",
  "m07-register-and-emaratax",
  "m08-what-ct-is",
  "m10-salary-wps",
  "m11-cash-and-budget",
];

export const PATHS: LearningPath[] = [
  {
    id: "beginner",
    title: "Beginner path",
    summary: "Every lesson marked Beginner, in course order. Start here if debit and credit are new words.",
    lessonIds: lessons.filter((lesson) => lesson.difficulty === "beginner").map((lesson) => lesson.id),
  },
  {
    id: "owner",
    title: "Business owner path",
    summary: "Enough to read your own numbers, a VAT position and a corporate tax estimate without becoming the bookkeeper.",
    lessonIds: ownerIds,
  },
  {
    id: "advanced",
    title: "Advanced / group finance path",
    summary: "The Advanced lessons, including groups, foreign currency and cross-border VAT.",
    lessonIds: lessons.filter((lesson) => lesson.difficulty === "advanced").map((lesson) => lesson.id),
  },
];

export function difficultyLabel(difficulty: "beginner" | "intermediate" | "advanced"): string {
  if (difficulty === "beginner") return "Beginner";
  if (difficulty === "intermediate") return "Intermediate";
  return "Advanced";
}
