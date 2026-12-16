import { lessons } from "@/lib/content/index";
import { courseAction } from "@/lib/learn/flow";
import { PATHS } from "@/lib/paths";
import type { AcademyData } from "@/lib/storage/types";

export function hasCourseProgress(data: AcademyData): boolean {
  return Object.keys(data.completedLessons).length > 0 || Object.keys(data.quizResults).length > 0;
}

export function postAuthPath(mode: "sign-in" | "sign-up", data: AcademyData): string {
  if (mode === "sign-up") return "/welcome";
  if (hasCourseProgress(data) || data.welcomed) return "/dashboard";
  return "/welcome";
}

export function firstLessonMinutes(): number {
  const lesson = lessons.find((item) => item.id === PATHS[0]?.lessonIds[0]);
  return lesson?.minutes ?? 15;
}

export function emptyProgressCopy(): string {
  return `You haven't started yet. Your first lesson takes about ${firstLessonMinutes()} minutes.`;
}

export function pathMinutes(pathId: string): number {
  const path = PATHS.find((item) => item.id === pathId);
  if (!path) return 0;
  return path.lessonIds.reduce((sum, id) => sum + (lessons.find((lesson) => lesson.id === id)?.minutes ?? 0), 0);
}

export function formatPathTime(minutes: number): string {
  if (minutes < 60) return `about ${minutes} minutes`;
  const hours = Math.round(minutes / 60);
  return `about ${hours} hour${hours === 1 ? "" : "s"}`;
}

export function accountStartLabel(data: AcademyData): { label: string; href: string; percent: number } {
  const action = courseAction(data);
  const done = Object.keys(data.completedLessons).length;
  const percent = lessons.length === 0 ? 0 : Math.round((done / lessons.length) * 100);
  if (action.label.startsWith("Continue")) {
    const title = action.label.replace(/^Continue · /, "");
    return { label: `Continue: ${title}`, href: action.href, percent };
  }
  return { label: action.label, href: action.href, percent };
}
