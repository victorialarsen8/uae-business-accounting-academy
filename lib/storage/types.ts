import type { JournalEntry } from "@/lib/ledger/engine";

export interface QuizSave {
  score: number;
  total: number;
  at: string;
}

export interface SimulatorSave {
  entries: JournalEntry[];
  stepIndex: number;
  correct: number;
  mistakes: number;
  corrected: number;
  completed: boolean;
}

export interface AcademyData {
  version: 1;
  displayName: string;
  theme: "light" | "dark" | "system";
  completedLessons: Record<string, string>;
  quizResults: Record<string, QuizSave>;
  notes: Record<string, string>;
  bookmarks: string[];
  simulator: Record<string, SimulatorSave>;
  notebook: string;
}

export const STORAGE_KEY = "uaa.v1";

export function emptyAcademyData(): AcademyData {
  return {
    version: 1,
    displayName: "",
    theme: "system",
    completedLessons: {},
    quizResults: {},
    notes: {},
    bookmarks: [],
    simulator: {},
    notebook: "",
  };
}
