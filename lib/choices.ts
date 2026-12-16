export type ChoiceVisual = "idle" | "selected" | "correct" | "incorrect";

export function choiceVisual(input: { selected: boolean; verdict?: "correct" | "incorrect" | null }): ChoiceVisual {
  if (input.verdict === "correct" || input.verdict === "incorrect") return input.verdict;
  return input.selected ? "selected" : "idle";
}

/** Filled burgundy is only the pre-answer selection. Correct and incorrect stay on the existing feedback colours. */
export function choiceOptionClass(visual: ChoiceVisual): string {
  if (visual === "selected") return "border-[#6e1d2b] bg-[#6e1d2b] text-[#fbf7f0]";
  if (visual === "correct") return "border-[#1d5c3d] bg-[#eef6f1] text-[#1e1a17] dark:bg-[#143026] dark:text-[#f6f1e8]";
  if (visual === "incorrect") return "border-[#8c2a2a] bg-[#f8ecec] text-[#1e1a17] dark:bg-[#3a1818] dark:text-[#f6f1e8]";
  return "border-line bg-paper text-ink";
}
