import Link from "next/link";
import { notFound } from "next/navigation";
import { getModule, lessonsInModule, modules } from "@/lib/content/index";
import { difficultyLabel } from "@/lib/paths";

export function generateStaticParams() {
  return modules.map((module) => ({ moduleId: module.id }));
}

export default async function ModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const course = getModule(moduleId);
  if (!course) notFound();
  const items = lessonsInModule(course.id);
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Module {course.number}</p>
      <h1 className="font-display mt-2 text-5xl">{course.title}</h1>
      <p className="mt-3 leading-7">{course.summary}</p>
      <ul className="mt-6 space-y-3">
        {items.map((lesson, index) => (
          <li key={lesson.id}>
            <Link href={`/learn/${course.id}/${lesson.id}`} className="panel block p-4">
              <span className="text-xs text-gold">{index + 1} · {difficultyLabel(lesson.difficulty)}</span>
              <span className="mt-1 block text-lg">{lesson.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      {course.id === "m03" ? <p className="mt-6 text-sm"><Link className="text-gold underline" href="/simulator">The bookkeeping simulator posts these ideas into a full year.</Link></p> : null}
      {course.id === "m05" ? <p className="mt-6 text-sm"><Link className="text-gold underline" href="/calculators">The statement lab on the calculators page recalculates as you change the figures.</Link></p> : null}
    </div>
  );
}
