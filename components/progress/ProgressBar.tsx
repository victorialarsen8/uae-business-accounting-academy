"use client";

import { useId } from "react";
import { normalizeCompletionColor } from "@/lib/completion";

export function ProgressBar({
  percent,
  label,
  color,
  size = "md",
  labelId,
  showLabel = true,
}: {
  percent: number;
  label: string;
  color?: string;
  size?: "slim" | "md" | "lg";
  labelId?: string;
  showLabel?: boolean;
}) {
  const autoId = useId();
  const id = labelId ?? autoId;
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const height = size === "slim" ? "h-1" : size === "lg" ? "h-3" : "h-2";
  return (
    <div className="min-w-0">
      {showLabel ? <p id={id} className="mb-1 text-xs leading-5 text-muted">{label}</p> : <p id={id} className="sr-only">{label}</p>}
      <div
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={label}
        className={`progress-track ${height}`}
      >
        <div className={`progress-fill ${height}`} style={{ width: `${clamped}%`, background: normalizeCompletionColor(color) }} />
      </div>
    </div>
  );
}
