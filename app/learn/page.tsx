import Link from "next/link";
import { lessonsInModule, modules } from "@/lib/content/index";

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Twelve modules</p>
      <h1 className="font-display mt-2 text-5xl">Learn accounting</h1>
      <p className="mt-3 max-w-2xl leading-7 text-muted">Start at module 1 if the words debit and credit are new. Each lesson ends in a quiz with an explanation, and the numbers are in dirhams.</p>
      <div className="mt-8 space-y-4">
        {modules.map((module) => (
          <section key={module.id} className="panel p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl">{module.number}. {module.title}</h2>
              <p className="text-sm text-muted">{module.level} · {module.minutes} min</p>
            </div>
            <p className="mt-2 leading-7">{module.summary}</p>
            <ul className="mt-3 list-disc pl-5 text-sm leading-6">
              {module.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}
            </ul>
            <ol className="mt-4 space-y-1 text-sm">
              {lessonsInModule(module.id).map((lesson) => (
                <li key={lesson.id}>
                  <Link className="underline" href={`/learn/${module.id}/${lesson.id}`}>{lesson.title}</Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
