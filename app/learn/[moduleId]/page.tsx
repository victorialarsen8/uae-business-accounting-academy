import Link from "next/link";
import { notFound } from "next/navigation";
import { ModuleCta } from "@/components/actions/Actions";
import { getModule, lessonsInModule, modules } from "@/lib/content/index";
import { moduleMinutes } from "@/lib/learn/intro";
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
      <Link href="/learn" className="text-sm text-gold">Back to lessons</Link>
      <p className="mt-3 text-xs tracking-[0.18em] text-gold uppercase">Module {course.number}</p>
      <h1 className="font-display mt-2 text-5xl">{course.title}</h1>
      <p className="mt-3 leading-7">{course.summary}</p>
      <p className="mt-3 text-sm text-muted">{course.level} · {moduleMinutes(course.id)} min from the lesson estimates · {course.prerequisites}</p>
      <section className="panel mt-6 p-5">
        <h2 className="font-display text-3xl">By the end of this module</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6">
          {course.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}
        </ul>
        <h2 className="font-display mt-5 text-2xl">Why this matters for a UAE business</h2>
        <p className="mt-2 leading-7">{course.whyUae}</p>
      </section>
      <div className="mt-6"><ModuleCta moduleId={course.id} /></div>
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
