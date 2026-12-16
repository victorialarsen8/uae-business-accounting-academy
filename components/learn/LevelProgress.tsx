"use client";

import { useAcademy } from "@/components/academy/AcademyProvider";
import { doneCardStyle, DoneMark } from "@/components/completion/DoneMark";
import { difficultyLabel } from "@/lib/paths";
import { difficultyProgress, levelDone } from "@/lib/progress";

const LEVELS = ["beginner", "intermediate", "advanced"] as const;

export function LevelProgress() {
  const { data } = useAcademy();
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {LEVELS.map((level) => {
        const progress = difficultyProgress(data, level);
        const done = levelDone(data, level);
        return (
          <div key={level} className="panel p-4" style={doneCardStyle(done, data.completionColor)}>
            <p className="text-xs tracking-[0.14em] text-gold uppercase">{difficultyLabel(level)}</p>
            <p className="font-display mt-1 text-3xl">{progress.done} of {progress.total} lessons</p>
            <div className="mt-3 h-2 rounded-full bg-bg" aria-hidden="true">
              <div className="h-2 rounded-full bg-[#6e1d2b]" style={{ width: `${progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100)}%` }} />
            </div>
            {done ? <div className="mt-2"><DoneMark color={data.completionColor} label="Level complete" /></div> : null}
          </div>
        );
      })}
    </div>
  );
}
