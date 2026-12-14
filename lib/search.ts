import { lessons, terms } from "@/lib/content/index";

export interface SearchHit {
  kind: "lesson" | "term";
  title: string;
  href: string;
  excerpt: string;
}

function haystack(parts: string[]): string {
  return parts.join(" ").toLowerCase();
}

export function searchAcademy(query: string): SearchHit[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lessonHits: SearchHit[] = lessons
    .map((lesson) => {
      const text = haystack([
        lesson.title,
        lesson.plainEnglish.join(" "),
        lesson.terminology.map((item) => `${item.term} ${item.definition}`).join(" "),
        lesson.takeaways.join(" "),
      ]);
      return { lesson, text };
    })
    .filter(({ text }) => words.every((word) => text.includes(word)))
    .map(({ lesson, text }) => {
      const first = words[0];
      const at = text.indexOf(first);
      const excerpt = text.slice(Math.max(0, at - 40), at + 120).trim();
      return {
        kind: "lesson" as const,
        title: lesson.title,
        href: `/learn/${lesson.moduleId}/${lesson.id}`,
        excerpt,
      };
    });

  const termHits: SearchHit[] = terms
    .filter((term) => words.every((word) => haystack([term.term, term.definition]).includes(word)))
    .map((term) => ({
      kind: "term" as const,
      title: term.term,
      href: `/dictionary#${encodeURIComponent(term.term)}`,
      excerpt: term.definition,
    }));

  return [...termHits, ...lessonHits].slice(0, 20);
}
