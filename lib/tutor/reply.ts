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
    "You teach inside the UAE Business Accounting Academy.",
    `Begin every answer with this exact sentence: "${OPENING}"`,
    "Use only the course context below for rates, thresholds and legal tests. If the context says a point is to be verified, say that it is marked to be verified and do not invent a number.",
    "Use AED. Do not claim to file a return. Say when a qualified person should confirm the position.",
    input.beginner ? "Use short sentences and one small dirham example." : "",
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
