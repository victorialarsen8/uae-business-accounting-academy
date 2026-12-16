export type Difficulty = "beginner" | "intermediate" | "advanced";
export type FactScope = "Federal" | "Emirate-specific" | "Free zone";
export type FactStatus = "verified" | "sources-differ" | "to-be-verified";

export interface RegulatoryFact {
  id: string;
  title: string;
  statement: string;
  legalBasis: string;
  sourceName: string;
  sourceUrl: string;
  effectiveDate: string;
  lastVerified: string;
  scope: FactScope;
  status: FactStatus;
}

export interface DictionaryTerm {
  term: string;
  definition: string;
  moduleId: string;
}

export interface ModuleMeta {
  id: string;
  number: number;
  title: string;
  level: string;
  minutes: number;
  summary: string;
  outcomes: string[];
  whyUae: string;
  prerequisites: string;
}

export interface QuizQuestion {
  prompt: string;
  choices: string[];
  answer: number;
  why: string;
}

export type LessonVisual =
  | { type: "table"; title: string; caption: string; headers: string[]; rows: string[][] }
  | { type: "flow"; title: string; caption: string; steps: string[] }
  | { type: "equation"; title: string; caption: string; left: string; right: string }
  | { type: "bars"; title: string; caption: string; bars: { label: string; value: number }[] };

export type ScenarioFact = { label: string; value: string };

export type LessonExercise =
  | { type: "choice"; prompt: string; choices: string[]; answer: number; why: string }
  | { type: "numeric"; prompt: string; answerAed: number; toleranceAed?: number; why: string; commonMistakes: { valueAed: number; hint: string }[]; facts?: ScenarioFact[] }
  | { type: "journal"; prompt: string; lines: { account: string; side: "debit" | "credit"; amountAed: number }[]; why: string; facts?: ScenarioFact[] };

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  difficulty: Difficulty;
  minutes: number;
  plainEnglish: string[];
  terminology: { term: string; definition: string }[];
  whyItMatters: string;
  steps: { title: string; detail: string }[];
  scenario: { title: string; place: string; narrative: string; rows: { label: string; value: string }[] };
  visual: LessonVisual;
  exercise: LessonExercise;
  mistakes: { title: string; detail: string }[];
  quiz: QuizQuestion[];
  takeaways: string[];
  factIds: string[];
}
