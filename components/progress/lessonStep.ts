"use client";

import { useEffect, useSyncExternalStore } from "react";

export interface LessonStepState {
  lessonId: string;
  moduleId: string;
  moduleNumber: number;
  step: number;
  total: number;
  begun: boolean;
  complete: boolean;
}

let current: LessonStepState | null = null;
const listeners = new Set<() => void>();

function same(left: LessonStepState | null, right: LessonStepState | null): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  return left.lessonId === right.lessonId && left.moduleId === right.moduleId && left.moduleNumber === right.moduleNumber && left.step === right.step && left.total === right.total && left.begun === right.begun && left.complete === right.complete;
}

export function writeLessonStep(next: LessonStepState | null) {
  if (same(current, next)) return;
  current = next;
  listeners.forEach((listener) => listener());
}

export function useLessonStep(): LessonStepState | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}

export function useReportLessonStep(state: LessonStepState) {
  const { lessonId, moduleId, moduleNumber, step, total, begun, complete } = state;
  useEffect(() => {
    writeLessonStep({ lessonId, moduleId, moduleNumber, step, total, begun, complete });
    document.documentElement.dataset.lesson = "1";
    return () => {
      writeLessonStep(null);
      delete document.documentElement.dataset.lesson;
    };
  }, [lessonId, moduleId, moduleNumber, step, total, begun, complete]);
}
