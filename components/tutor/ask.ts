export interface TutorTurn {
  role: "user" | "assistant";
  content: string;
  links?: { title: string; href: string }[];
}

export async function askTutor(input: {
  messages: { role: string; content: string }[];
  explainLikeBeginner?: boolean;
  page?: { title: string; excerpt: string };
}): Promise<{ answer: string; links?: { title: string; href: string }[]; remaining?: number }> {
  const response = await fetch("/api/tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = (await response.json()) as { answer?: string; links?: { title: string; href: string }[]; remaining?: number };
  return {
    answer: payload.answer?.trim() || "Here is the closest place to start: open Learn Accounting and search for one word from your question.",
    links: payload.links,
    remaining: payload.remaining,
  };
}
