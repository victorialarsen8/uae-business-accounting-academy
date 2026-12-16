import { getLesson, getModule, lessons } from "@/lib/content/index";
import { whyLine } from "@/lib/learn/intro";

export interface TutorPageContext {
  title: string;
  excerpt: string;
  starters: string[];
}

export function tutorPageContext(pathname: string): TutorPageContext {
  const lessonMatch = pathname.match(/^\/learn\/([^/]+)\/([^/]+)/);
  if (lessonMatch) {
    const lesson = getLesson(lessonMatch[1], lessonMatch[2]);
    if (lesson) {
      return {
        title: lesson.title,
        excerpt: `${whyLine(lesson.whyItMatters)} ${lesson.plainEnglish[0] ?? ""}`.slice(0, 500),
        starters: [
          `What is "${lesson.title}" about, in plain words?`,
          `Give me a small AED example for ${lesson.title}.`,
          "Which word here should I learn first?",
        ],
      };
    }
  }
  const moduleMatch = pathname.match(/^\/learn\/([^/]+)$/);
  if (moduleMatch) {
    const course = getModule(moduleMatch[1]);
    if (course) {
      const first = lessons.find((lesson) => lesson.moduleId === course.id);
      return {
        title: course.title,
        excerpt: course.summary,
        starters: [
          `Why does ${course.title} matter for a UAE business?`,
          first ? `What will I learn in ${first.title}?` : "Where should I start in this module?",
          "Explain one term from this module simply.",
        ],
      };
    }
  }
  return {
    title: "The Financial Founder",
    excerpt: "The student is browsing The Financial Founder, a UAE business accounting academy, not a single lesson.",
    starters: [
      "Where should a new learner start?",
      "What is VAT at 5%, in plain words?",
      "How is profit different from the bank balance?",
    ],
  };
}
