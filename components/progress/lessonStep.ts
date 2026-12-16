"use client";

import { useEffect, useSyncExternalStore } from "react";

export interface LessonStepState {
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
  return left.step === right.step && left.total === right.total && left.begun === right.begun && left.complete === right.complete;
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
  const { step, total, begun, complete } = state;
  useEffect(() => {
    writeLessonStep({ step, total, begun, complete });
    document.documentElement.dataset.lesson = "1";
    return () => {
      writeLessonStep(null);
      delete document.documentElement.dataset.lesson;
    };
  }, [step, total, begun, complete]);
}
