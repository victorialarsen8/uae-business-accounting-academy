import type { Lesson } from "@/lib/content/types";
import { lessonsInModule } from "@/lib/content/index";

export function lessonObjectives(lesson: Lesson): string[] {
  return lesson.takeaways.slice(0, 4);
}

export function whyLine(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.*?[.!?](?=\s|$)/);
  return match ? match[0] : trimmed;
}

export function moduleMinutes(moduleId: string): number {
  return lessonsInModule(moduleId).reduce((sum, lesson) => sum + lesson.minutes, 0);
}
