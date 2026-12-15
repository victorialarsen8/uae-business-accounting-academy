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
            <p className="font-display mt-1 text-3xl">{progress.done}/{progress.total}</p>
            <p className="text-sm text-muted">lessons finished</p>
            {done ? <div className="mt-2"><DoneMark color={data.completionColor} label="Level complete" /></div> : null}
          </div>
        );
      })}
    </div>
  );
}
