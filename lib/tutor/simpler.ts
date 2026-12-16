export type SimplerBasis = "draft" | "answer" | "lesson";

export function simplerPrompt(input: {
  draft: string;
  lastAnswer: string;
  pageTitle: string;
  pageExcerpt: string;
}): { text: string; basis: SimplerBasis } {
  const rewrite = "Rewrite this in simpler words, with a tiny AED example.";
  const draft = input.draft.trim();
  if (draft) return { basis: "draft", text: `${rewrite}\n\n${draft}` };
  const lastAnswer = input.lastAnswer.trim();
  if (lastAnswer) return { basis: "answer", text: `${rewrite}\n\n${lastAnswer}` };
  const lesson = [input.pageTitle.trim(), input.pageExcerpt.trim()].filter(Boolean).join("\n\n");
  return { basis: "lesson", text: `${rewrite}\n\n${lesson || "The Financial Founder, a UAE business accounting academy."}` };
}
