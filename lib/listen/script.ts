import type { Lesson } from "@/lib/content/types";
import { factsForLesson } from "@/lib/content/index";

export interface ListenCard {
  title: string;
  text: string;
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Stable fingerprint of the spoken cards, so a lesson edit invalidates its recap. */
export function listenScriptHash(cards: ListenCard[]): string {
  const data = cards.map((card) => `${card.title}\n${card.text}`).join("\n\n");
  let hash = 2166136261;
  for (let index = 0; index < data.length; index += 1) {
    hash ^= data.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function listenScript(lesson: Lesson): { cards: ListenCard[]; words: number } {
  const unverified = factsForLesson(lesson).filter((fact) => fact.status === "to-be-verified");
  const cards: ListenCard[] = [
    {
      title: "In a minute",
      text: `Welcome back. This is a short listen for ${lesson.title}. ${lesson.plainEnglish[0]}`,
    },
    ...lesson.plainEnglish.slice(1).map((paragraph, index) => ({
      title: index === 0 ? "The idea" : "A little further",
      text: paragraph,
    })),
    {
      title: "Words worth keeping",
      text: lesson.terminology.map((item) => `${item.term}. ${item.definition}`).join(" "),
    },
    {
      title: "Why it matters",
      text: lesson.whyItMatters,
    },
    {
      title: "Take with you",
      text: `Three things to keep. ${lesson.takeaways.join(" ")}`,
    },
  ];
  if (unverified.length) {
    cards.push({
      title: "To be verified",
      text: `Some points in this lesson are marked to be verified. ${unverified.map((fact) => fact.title).join(". ")}. Do not treat those as a finished figure. Check the fact card and the official source.`,
    });
  }
  cards.push({
    title: "Before you go",
    text: "That is the recap. The numbers in this course come from the fact cards, not from memory. When you are ready, try the exercise, or replay this more slowly.",
  });
  const words = wordCount(cards.map((card) => card.text).join(" "));
  return { cards, words };
}
