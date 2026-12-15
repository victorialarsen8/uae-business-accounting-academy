import factsJson from "@/content/regulatory/facts.json";
import termsJson from "@/content/dictionary/terms.json";
import modulesJson from "@/content/curriculum/modules.json";
import { lessonsA } from "@/content/curriculum/lessons-a";
import { lessonsB } from "@/content/curriculum/lessons-b";
import { lessonsC } from "@/content/curriculum/lessons-c";
import { lessonsD } from "@/content/curriculum/lessons-d";
import type { DictionaryTerm, Lesson, ModuleMeta, RegulatoryFact } from "@/lib/content/types";

export const facts = factsJson as RegulatoryFact[];
export const terms = termsJson as DictionaryTerm[];
export const modules = modulesJson as ModuleMeta[];
export const lessons: Lesson[] = [...lessonsA, ...lessonsB, ...lessonsC, ...lessonsD];

export function getModule(id: string): ModuleMeta | undefined {
  return modules.find((module) => module.id === id);
}

export function lessonsInModule(moduleId: string): Lesson[] {
  return lessons.filter((lesson) => lesson.moduleId === moduleId);
}

export function getLesson(moduleId: string, lessonId: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.moduleId === moduleId && lesson.id === lessonId);
}

export function getFact(id: string): RegulatoryFact | undefined {
  return facts.find((fact) => fact.id === id);
}

export function factsForLesson(lesson: Lesson): RegulatoryFact[] {
  return lesson.factIds.map((id) => getFact(id)).filter((fact): fact is RegulatoryFact => Boolean(fact));
}

export function nextLesson(lesson: Lesson): Lesson | undefined {
  const index = lessons.findIndex((item) => item.id === lesson.id);
  return lessons[index + 1];
}
