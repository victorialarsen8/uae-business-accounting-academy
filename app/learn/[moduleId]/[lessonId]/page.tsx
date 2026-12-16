import { notFound } from "next/navigation";
import { LessonView } from "@/components/lesson/LessonView";
import { getLesson, lessons } from "@/lib/content/index";

export function generateStaticParams() {
  return lessons.map((lesson) => ({ moduleId: lesson.moduleId, lessonId: lesson.id }));
}

export default async function LessonPage({ params }: { params: Promise<{ moduleId: string; lessonId: string }> }) {
  const { moduleId, lessonId } = await params;
  const lesson = getLesson(moduleId, lessonId);
  if (!lesson) notFound();
  return <LessonView key={lesson.id} lesson={lesson} />;
}
