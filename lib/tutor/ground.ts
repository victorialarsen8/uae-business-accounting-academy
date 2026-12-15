import { facts, lessons, terms } from "@/lib/content/index";
import type { RegulatoryFact } from "@/lib/content/types";

export interface GroundLink {
  title: string;
  href: string;
  kind: "lesson" | "term" | "fact";
}

export interface Grounding {
  links: GroundLink[];
  unverified: string[];
  context: string;
  libraryAnswer: string;
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2);
}

function score(haystack: string, words: string[]): number {
  const text = haystack.toLowerCase();
  return words.reduce((sum, word) => sum + (text.includes(word) ? 1 : 0), 0);
}

export function groundQuestion(question: string): Grounding {
  const words = tokens(question);
  const lessonHits = lessons
    .map((lesson) => ({
      lesson,
      score: score([lesson.title, lesson.plainEnglish.join(" "), lesson.terminology.map((item) => item.term).join(" "), lesson.takeaways.join(" ")].join(" "), words),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const termHits = terms
    .map((term) => ({ term, score: score(`${term.term} ${term.definition}`, words) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const factHits = facts
    .map((fact) => ({ fact, score: score(`${fact.title} ${fact.statement}`, words) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const links: GroundLink[] = [
    ...lessonHits.map(({ lesson }) => ({
      kind: "lesson" as const,
      title: lesson.title,
      href: `/learn/${lesson.moduleId}/${lesson.id}`,
    })),
    ...termHits.map(({ term }) => ({
      kind: "term" as const,
      title: term.term,
      href: `/dictionary#${encodeURIComponent(term.term)}`,
    })),
    ...factHits.map(({ fact }) => ({
      kind: "fact" as const,
      title: fact.title,
      href: "/compliance",
    })),
  ];

  const unverified = factHits
    .map(({ fact }) => fact)
    .filter((fact): fact is RegulatoryFact => fact.status === "to-be-verified")
    .map((fact) => fact.title);

  const top = lessonHits[0]?.lesson;
  const contextParts = [
    top ? `Lesson: ${top.title}\n${top.plainEnglish.join("\n")}\nTakeaways: ${top.takeaways.join(" ")}` : "No close lesson.",
    termHits.map(({ term }) => `Glossary: ${term.term} — ${term.definition}`).join("\n"),
    factHits.map(({ fact }) => `Fact (${fact.status}): ${fact.title} — ${fact.statement}`).join("\n"),
  ];

  const unverifiedLine = unverified.length
    ? `Marked to be verified in the course: ${unverified.join("; ")}.`
    : "The matched fact cards are not flagged to be verified.";

  const libraryAnswer = [
    "From the course library, not an AI model.",
    top ? top.plainEnglish[0] : "Nothing in the lessons matched those words closely. Try a shorter phrase, such as debit, VAT, or tax group.",
    top ? `The lesson is “${top.title}”.` : "",
    termHits[0] ? `${termHits[0].term.term}: ${termHits[0].term.definition}` : "",
    unverifiedLine,
    "Tax figures in that answer come from the course's fact cards. Compare a rate with the Compliance Centre before you rely on it.",
  ]
    .filter(Boolean)
    .join("\n\n");

  return { links, unverified, context: contextParts.filter(Boolean).join("\n\n"), libraryAnswer };
}
