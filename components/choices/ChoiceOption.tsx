"use client";

import { choiceOptionClass, choiceVisual } from "@/lib/choices";

export function ChoiceOption({
  label,
  selected,
  verdict = null,
  onSelect,
}: {
  label: string;
  selected: boolean;
  verdict?: "correct" | "incorrect" | null;
  onSelect: () => void;
}) {
  const visual = choiceVisual({ selected, verdict });
  const mark = visual === "incorrect" ? "×" : visual === "idle" ? "" : "✓";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2 text-left text-sm ${choiceOptionClass(visual)}`}
    >
      <span aria-hidden="true" className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] leading-none ${visual === "idle" ? "border-current" : "border-current bg-current/10"}`}>
        {mark}
      </span>
      <span>{label}</span>
    </button>
  );
}
