"use client";

import Link from "next/link";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { lessons, modules } from "@/lib/content/index";
import { completionRatio, levelName, moduleProgress, quizAverage, recommendedLesson, strengthsAndGaps } from "@/lib/progress";

export function Dashboard() {
  const { data } = useAcademy();
  const ratio = completionRatio(data);
  const level = levelName(ratio);
  const average = quizAverage(data);
  const next = recommendedLesson(data);
  const { strong, weak } = strengthsAndGaps(data);
  const bookmarks = lessons.filter((lesson) => data.bookmarks.includes(lesson.id));
  const simulatorRuns = Object.values(data.simulator);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <p className="text-xs tracking-[0.22em] text-gold uppercase">For owners who did not train as accountants</p>
          <h1 className="font-display mt-2 text-5xl leading-none md:text-6xl">See the business the way the books see it.</h1>
          <p className="mt-4 max-w-xl leading-7 text-muted">
            A pathway from a first debit to a UAE VAT return and a corporate tax estimate, in dirhams, with every rate tied to a source. Built for Victoria Larsen and the directors of operating companies in Dubai and Ras Al Khaimah.
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs tracking-[0.16em] text-gold uppercase">Your level</p>
          <p className="font-display mt-2 text-4xl">{level}</p>
          <div className="mt-4 h-2 rounded-full bg-bg">
            <div className="h-2 rounded-full bg-[#6e1d2b]" style={{ width: `${Math.round(ratio * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">{Math.round(ratio * 100)}% of lessons completed on this device.</p>
          <p className="mt-2 text-sm">Quiz average: {average === null ? "No quizzes yet" : `${Math.round(average * 100)}%`}</p>
        </div>
      </header>

      {next ? (
        <Link href={next.href} className="panel block p-5">
          <p className="text-xs tracking-[0.16em] text-gold uppercase">Today</p>
          <p className="font-display mt-1 text-3xl">{next.title}</p>
          <p className="mt-2 text-sm leading-6 text-muted">{next.reason}</p>
        </Link>
      ) : (
        <p className="panel p-5">You have finished every lesson on this device. The certificates on the progress page are still non-accredited.</p>
      )}

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {modules.map((module) => {
          const progress = moduleProgress(data, module.id);
          return (
            <Link key={module.id} href={`/learn/${module.id}`} className="panel p-4">
              <p className="text-xs text-gold">0{module.number}</p>
              <p className="mt-1 font-medium">{module.title}</p>
              <p className="mt-2 text-sm text-muted">{progress.done}/{progress.total} lessons · {module.level}</p>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="panel p-4">
          <h2 className="font-display text-2xl">Strengths</h2>
          <p className="mt-2 text-sm leading-6">{strong.length ? strong.join(", ") : "Quizzes will show this once you have a few scores above 80%."}</p>
        </div>
        <div className="panel p-4">
          <h2 className="font-display text-2xl">Needs another pass</h2>
          <p className="mt-2 text-sm leading-6">{weak.length ? weak.join(", ") : "Nothing under 60% yet."}</p>
        </div>
        <div className="panel p-4">
          <h2 className="font-display text-2xl">Simulator</h2>
          <p className="mt-2 text-sm leading-6">{simulatorRuns.length ? `${simulatorRuns.filter((run) => run.completed).length} company year${simulatorRuns.length === 1 ? "" : "s"} finished.` : "No virtual company yet."}</p>
          <Link href="/simulator" className="mt-2 inline-block text-sm text-gold">Run a year</Link>
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl">Bookmarks</h2>
        <ul className="mt-3 space-y-2">
          {bookmarks.length === 0 ? <li className="text-sm text-muted">Bookmark a lesson and it stays here.</li> : bookmarks.map((lesson) => (
            <li key={lesson.id}><Link className="underline" href={`/learn/${lesson.moduleId}/${lesson.id}`}>{lesson.title}</Link></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
