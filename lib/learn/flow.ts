import { lessons, lessonsInModule } from "@/lib/content/index";
import { PATHS } from "@/lib/paths";
import { lessonDone } from "@/lib/progress";
import type { AcademyData } from "@/lib/storage/types";
import type { Lesson } from "@/lib/content/types";

export const LESSON_STEP_COUNT = 5;

export interface FlowAction {
  label: string;
  href: string;
  tone: "primary" | "review";
}

function lessonHref(lesson: Lesson): string {
  return `/learn/${lesson.moduleId}/${lesson.id}`;
}

function lessonsForPath(pathId: string | undefined): Lesson[] {
  const path = PATHS.find((item) => item.id === pathId) ?? PATHS[0];
  return path.lessonIds
    .map((id) => lessons.find((lesson) => lesson.id === id))
    .filter((lesson): lesson is Lesson => Boolean(lesson));
}

export function courseAction(data: AcademyData): FlowAction {
  const items = lessonsForPath(data.pathId);
  const first = items[0];
  if (!first) return { label: "Start course", href: "/learn", tone: "primary" };
  const started = items.some((lesson) => lessonDone(data, lesson.id));
  if (!started) return { label: "Start course", href: lessonHref(first), tone: "primary" };
  const next = items.find((lesson) => !lessonDone(data, lesson.id));
  if (next) return { label: `Continue · ${next.title}`, href: lessonHref(next), tone: "primary" };
  return { label: "Review course", href: lessonHref(first), tone: "review" };
}

export function moduleAction(data: AcademyData, moduleId: string): FlowAction {
  const items = lessonsInModule(moduleId);
  const first = items[0];
  const home = `/learn/${moduleId}`;
  if (!first) return { label: "Start module", href: home, tone: "primary" };
  const done = items.filter((lesson) => lessonDone(data, lesson.id)).length;
  if (done === 0) return { label: "Start module", href: lessonHref(first), tone: "primary" };
  if (done === items.length) return { label: "Review module", href: lessonHref(first), tone: "review" };
  const next = items.find((lesson) => !lessonDone(data, lesson.id)) ?? first;
  return { label: "Continue module", href: lessonHref(next), tone: "primary" };
}

export function lessonCanComplete(quizCount: number, answered: boolean): boolean {
  return quizCount === 0 || answered;
}

export function lessonStepLabel(step: number, total = LESSON_STEP_COUNT): string {
  return `Step ${step + 1} of ${total}`;
}

export function lessonStepPercent(stepIndex: number, total: number, begun: boolean, complete: boolean): number {
  if (total <= 0) return 0;
  if (complete) return 100;
  if (!begun) return 0;
  return Math.round(((stepIndex + 1) / total) * 100);
}

export function lessonStepCaption(stepIndex: number, total: number, begun: boolean, complete: boolean): string {
  const percent = lessonStepPercent(stepIndex, total, begun, complete);
  if (!begun && !complete) return "Not started";
  if (complete) return `Lesson complete · ${percent}%`;
  return `Step ${stepIndex + 1} of ${total} · ${percent}%`;
}

export function courseProgressLabel(percent: number): string {
  if (percent <= 0) return "Course progress · Not started";
  return `Course progress · ${Math.round(percent)}%`;
}

export function modulePositionLabel(moduleNumber: number, lessonIndex: number, lessonCount: number): string {
  const count = Math.max(lessonCount, 1);
  const index = Math.min(Math.max(lessonIndex, 1), count);
  return `Module ${moduleNumber} · Lesson ${index} of ${count}`;
}

export function moduleCountLabel(done: number, total: number): string {
  if (done <= 0) return "Not started";
  return `${done} of ${total} lessons`;
}

export function moduleHeaderMeter(input: {
  lessonCount: number;
  completedOthers: number;
  lessonComplete: boolean;
  begun: boolean;
  stepIndex: number;
  stepTotal: number;
}): { done: number; total: number; percent: number; donePercent: number; livePercent: number } {
  const total = input.lessonCount;
  const done = input.completedOthers + (input.lessonComplete ? 1 : 0);
  const fraction = input.lessonComplete || !input.begun || input.stepTotal <= 0 ? 0 : (input.stepIndex + 1) / input.stepTotal;
  const percent = total === 0 ? 0 : Math.round(((done + fraction) / total) * 100);
  const donePercent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent, donePercent, livePercent: Math.max(0, percent - donePercent) };
}
