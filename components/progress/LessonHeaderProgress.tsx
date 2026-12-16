"use client";

import { lessonStepCaption, lessonStepPercent } from "@/lib/learn/flow";
import { ProgressBar } from "@/components/progress/ProgressBar";
import { useLessonStep } from "@/components/progress/lessonStep";

export function LessonHeaderProgress() {
  const state = useLessonStep();
  if (!state) return null;
  const percent = lessonStepPercent(state.step, state.total, state.begun, state.complete);
  const label = lessonStepCaption(state.step, state.total, state.begun, state.complete);
  return (
    <div className="px-4 pb-2 md:px-8">
      <p id="lesson-step-progress" className="mb-1 text-[0.7rem] tracking-wide text-muted">{label}</p>
      <ProgressBar percent={percent} label={label} labelId="lesson-step-progress" showLabel={false} variant="step" size="slim" />
    </div>
  );
}
