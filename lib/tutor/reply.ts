import { capDecision, type TutorRole } from "@/lib/tutor/caps";
import { groundQuestion, type GroundLink } from "@/lib/tutor/ground";

export interface TutorReply {
  mode: "workers-ai" | "course-library";
  answer: string;
  links: GroundLink[];
  configured: boolean;
  capped: boolean;
}

const OPENING = "AI-generated general guidance — not verified regulatory advice.";

function withOpening(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith(OPENING)) return trimmed;
  return `${OPENING}\n\n${trimmed}`;
}

export async function composeTutorReply(input: {
  question: string;
  beginner: boolean;
  role: TutorRole;
  personal: number;
  global: number;
  configured: boolean;
  page?: { title: string; excerpt: string };
  complete: (system: string, user: string) => Promise<string | null>;
}): Promise<TutorReply> {
  const grounding = groundQuestion(input.question);
  const cap = capDecision({ role: input.role, personal: input.personal, global: input.global });
  const base = { links: grounding.links, configured: input.configured, capped: !cap.allowed };

  if (!input.configured || !cap.allowed) {
    const note = !input.configured
      ? "The AI tutor is not configured, so this answer is from the lessons and the glossary."
      : cap.reason === "global"
        ? "Today's shared tutor allowance is used, so this answer is from the lessons and the glossary."
        : "Today's personal tutor allowance is used, so this answer is from the lessons and the glossary.";
    return { ...base, mode: "course-library", answer: `${note}\n\n${grounding.libraryAnswer}` };
  }

  const system = [
    "You teach inside The Financial Founder, a UAE business accounting academy.",
    `Begin every answer with this exact sentence: "${OPENING}"`,
    "Write short, friendly answers in plain language. Define any accounting word you use, in the same sentence.",
    "Where a small everyday UAE example helps, use AED. Do not invent a tax rate, threshold, deadline or penalty.",
    "Use only the course context below for figures. If a figure is not in that context, say it is to be verified with the FTA.",
    "Use AED. Do not claim to file a return.",
    input.beginner ? "Explain it more simply: shorter sentences, one everyday analogy, and one tiny dirham example." : "",
    input.page?.title ? `The student is looking at ${input.page.title}. ${input.page.excerpt}` : "",
    grounding.context,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const text = await input.complete(system, input.question);
    if (!text || !text.trim()) {
      return { ...base, mode: "course-library", answer: `The model returned nothing usable.\n\n${grounding.libraryAnswer}` };
    }
    return { ...base, capped: false, mode: "workers-ai", answer: withOpening(text) };
  } catch {
    return { ...base, mode: "course-library", answer: `The model did not respond, so the course library answered instead.\n\n${grounding.libraryAnswer}` };
  }
}
