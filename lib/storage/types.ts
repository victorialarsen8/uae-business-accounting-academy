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

export interface MissionSave {
  choices: Record<string, string>;
  bank: string[];
  outputAed: number;
  inputAed: number;
  score: number;
  total: number;
  completed: boolean;
  at: string;
}

export interface ScenarioSave {
  score: number;
  total: number;
  at: string;
}

export interface AcademyData {
  version: 1;
  displayName: string;
  theme: "light" | "dark" | "system";
  completionColor: string;
  completedLessons: Record<string, string>;
  quizResults: Record<string, QuizSave>;
  notes: Record<string, string>;
  bookmarks: string[];
  simulator: Record<string, SimulatorSave>;
  notebook: string;
  missions: Record<string, MissionSave>;
  scenarios: Record<string, ScenarioSave>;
  pathId?: "beginner" | "owner" | "advanced";
  guideId?: string;
  welcomed?: boolean;
}

export const STORAGE_KEY = "uaa.v1";

export function emptyAcademyData(): AcademyData {
  return {
    version: 1,
    displayName: "",
    theme: "system",
    completionColor: "#1d5c3d",
    completedLessons: {},
    quizResults: {},
    notes: {},
    bookmarks: [],
    simulator: {},
    notebook: "",
    missions: {},
    scenarios: {},
  };
}
