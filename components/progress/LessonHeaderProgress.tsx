"use client";

import { useId } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { useLessonStep } from "@/components/progress/lessonStep";
import { normalizeCompletionColor } from "@/lib/completion";
import { lessonsInModule } from "@/lib/content/index";
import { courseProgressLabel, moduleHeaderMeter, modulePositionLabel } from "@/lib/learn/flow";
import { courseLessonProgress, lessonDone } from "@/lib/progress";

function Meter({
  label,
  percent,
  donePercent,
  livePercent,
  doneColor,
}: {
  label: string;
  percent: number;
  donePercent: number;
  livePercent: number;
  doneColor: string;
}) {
  const id = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const done = Math.max(0, Math.min(100, donePercent));
  const live = Math.max(0, Math.min(100 - done, livePercent));
  return (
    <div className="min-w-0 flex-1">
      <p id={id} className="mb-1.5 text-xs font-medium leading-4 text-ink">{label}</p>
      <div
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={label}
        className="header-meter"
      >
        {done > 0 ? (
          <div className={live > 0 ? "header-meter-done" : "header-meter-done header-meter-tip"} style={{ width: `${done}%`, ["--meter" as string]: doneColor }} />
        ) : null}
        {live > 0 ? <div className="header-meter-live" style={{ width: `${live}%` }} /> : null}
      </div>
    </div>
  );
}

export function LessonHeaderProgress() {
  const state = useLessonStep();
  const { data } = useAcademy();
  if (!state) return null;
  const course = courseLessonProgress(data);
  const items = lessonsInModule(state.moduleId);
  const lessonIndex = items.findIndex((lesson) => lesson.id === state.lessonId) + 1;
  const completedOthers = items.filter((lesson) => lesson.id !== state.lessonId && lessonDone(data, lesson.id)).length;
  const moduleMeter = moduleHeaderMeter({
    lessonCount: items.length,
    completedOthers,
    lessonComplete: state.complete || lessonDone(data, state.lessonId),
    begun: state.begun,
    stepIndex: state.step,
    stepTotal: state.total,
  });
  const completion = normalizeCompletionColor(data.completionColor);
  return (
    <div className="grid grid-cols-1 gap-3 px-4 pb-3 sm:grid-cols-2 sm:gap-6 md:px-8">
      <Meter
        label={courseProgressLabel(course.percent)}
        percent={course.percent}
        donePercent={course.percent}
        livePercent={0}
        doneColor="#6e1d2b"
      />
      <Meter
        label={modulePositionLabel(state.moduleNumber, lessonIndex, items.length || moduleMeter.total)}
        percent={moduleMeter.percent}
        donePercent={moduleMeter.donePercent}
        livePercent={moduleMeter.livePercent}
        doneColor={completion}
      />
    </div>
  );
}
