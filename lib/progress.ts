import { lessons, lessonsInModule, modules } from "@/lib/content/index";
import type { AcademyData } from "@/lib/storage/types";

export function countedProgress(done: number, total: number): { done: number; total: number; percent: number } {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}

export function courseLessonProgress(data: AcademyData): { done: number; total: number; percent: number } {
  return countedProgress(lessons.filter((lesson) => lessonDone(data, lesson.id)).length, lessons.length);
}

export function moduleLessonProgress(data: AcademyData, moduleId: string): { done: number; total: number; percent: number } {
  const items = lessonsInModule(moduleId);
  return countedProgress(items.filter((lesson) => lessonDone(data, lesson.id)).length, items.length);
}

export function completionRatio(data: AcademyData): number {
  if (lessons.length === 0) return 0;
  return Object.keys(data.completedLessons).length / lessons.length;
}

export function levelName(ratio: number): string {
  if (ratio >= 0.75) return "Confident financial manager";
  if (ratio >= 0.45) return "Practitioner";
  if (ratio >= 0.15) return "Developing";
  return "Foundation";
}

export function moduleProgress(data: AcademyData, moduleId: string): { done: number; total: number } {
  const items = lessonsInModule(moduleId);
  const done = items.filter((lesson) => data.completedLessons[lesson.id]).length;
  return { done, total: items.length };
}

export function quizAverage(data: AcademyData): number | null {
  const results = Object.values(data.quizResults);
  if (results.length === 0) return null;
  const score = results.reduce((sum, result) => sum + result.score / result.total, 0);
  return score / results.length;
}

export function recommendedLesson(data: AcademyData): { href: string; title: string; reason: string } | null {
  const weak = Object.entries(data.quizResults)
    .filter(([, result]) => result.total > 0 && result.score / result.total < 0.7)
    .sort((a, b) => a[1].score / a[1].total - b[1].score / b[1].total)[0];
  if (weak) {
    const lesson = lessons.find((item) => item.id === weak[0]);
    if (lesson) {
      return {
        href: `/learn/${lesson.moduleId}/${lesson.id}`,
        title: lesson.title,
        reason: "Your quiz score here was under 70%. A second pass will do more than a new topic.",
      };
    }
  }
  const next = lessons.find((lesson) => !data.completedLessons[lesson.id]);
  if (!next) return null;
  return {
    href: `/learn/${next.moduleId}/${next.id}`,
    title: next.title,
    reason: "This is the next unfinished lesson on the pathway.",
  };
}

export function strengthsAndGaps(data: AcademyData): { strong: string[]; weak: string[] } {
  const strong: string[] = [];
  const weak: string[] = [];
  for (const course of modules) {
    const ids = lessonsInModule(course.id).map((lesson) => lesson.id);
    const taken = ids.map((id) => data.quizResults[id]).filter(Boolean);
    if (taken.length === 0) continue;
    const avg = taken.reduce((sum, result) => sum + result.score / result.total, 0) / taken.length;
    if (avg >= 0.8) strong.push(course.title);
    else if (avg < 0.6) weak.push(course.title);
  }
  return { strong, weak };
}

const PASS = 0.7;

export function lessonPassed(data: AcademyData, lessonId: string): boolean {
  const result = data.quizResults[lessonId];
  return Boolean(result && result.total > 0 && result.score / result.total >= PASS);
}

export function lessonDone(data: AcademyData, lessonId: string): boolean {
  return Boolean(data.completedLessons[lessonId]) || lessonPassed(data, lessonId);
}

export function moduleDone(data: AcademyData, moduleId: string): boolean {
  const items = lessonsInModule(moduleId);
  return items.length > 0 && items.every((lesson) => lessonDone(data, lesson.id));
}

export function levelDone(data: AcademyData, difficulty: "beginner" | "intermediate" | "advanced"): boolean {
  const items = lessons.filter((lesson) => lesson.difficulty === difficulty);
  return items.length > 0 && items.every((lesson) => lessonDone(data, lesson.id));
}

export function difficultyProgress(data: AcademyData, difficulty: "beginner" | "intermediate" | "advanced"): { done: number; total: number } {
  const items = lessons.filter((lesson) => lesson.difficulty === difficulty);
  return { done: items.filter((lesson) => lessonDone(data, lesson.id)).length, total: items.length };
}

export function moduleCertificateReady(data: AcademyData, moduleId: string): boolean {
  const items = lessonsInModule(moduleId);
  if (items.length === 0) return false;
  return items.every((lesson) => {
    const result = data.quizResults[lesson.id];
    return result && result.total > 0 && result.score / result.total >= 0.7;
  });
}
