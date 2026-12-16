import { lessons, modules } from "@/lib/content/index";
import { formatPathTime } from "@/lib/welcome";

export interface CourseSize {
  moduleCount: number;
  lessonCount: number;
  minutes: number;
}

export function courseSize(): CourseSize {
  return {
    moduleCount: modules.length,
    lessonCount: lessons.length,
    minutes: lessons.reduce((sum, lesson) => sum + lesson.minutes, 0),
  };
}

export function courseSizeLabel(size: CourseSize = courseSize()): string {
  return `${size.moduleCount} modules · ${size.lessonCount} lessons · ${formatPathTime(size.minutes)}`;
}

export function courseSizeShort(size: CourseSize = courseSize()): string {
  return `${size.moduleCount} modules`;
}

export function courseSizeModulesLead(size: CourseSize = courseSize()): string {
  return `${size.moduleCount} modules · ${formatPathTime(size.minutes)}`;
}
