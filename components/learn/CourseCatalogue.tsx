"use client";

import Link from "next/link";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { CourseCta } from "@/components/actions/Actions";
import { doneCardStyle, DoneMark } from "@/components/completion/DoneMark";
import { lessons, lessonsInModule, modules } from "@/lib/content/index";
import { isNextLesson } from "@/lib/guidance";
import { PATHS, difficultyLabel } from "@/lib/paths";
import { lessonDone, moduleDone, recommendedLesson } from "@/lib/progress";

const FILTERS = ["all", "beginner", "intermediate", "advanced"] as const;

export function CourseCatalogue() {
  const { data } = useAcademy();
  const nextHref = recommendedLesson(data)?.href ?? null;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const color = data.completionColor;

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Thirteen modules</p>
      <h1 className="font-display mt-2 text-5xl">Learn accounting</h1>
      <p className="mt-3 max-w-2xl leading-7 text-muted">Filter by level, or follow a path. A finished lesson, module or level picks up your completion colour and a tick.</p>
      <div className="mt-5"><CourseCta /></div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Level filter">
        {FILTERS.map((item) => (
          <button key={item} type="button" aria-pressed={filter === item} className={`rounded-full border px-3 py-1 text-sm ${filter === item ? "border-[#6e1d2b] bg-[#6e1d2b] text-[#fbf7f0]" : "border-line"}`} onClick={() => setFilter(item)}>
            {item === "all" ? "All levels" : difficultyLabel(item)}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {PATHS.map((path) => {
          const next = path.lessonIds.map((id) => lessons.find((lesson) => lesson.id === id)).find((lesson) => lesson && !lessonDone(data, lesson.id));
          const href = next ? `/learn/${next.moduleId}/${next.id}` : "/learn";
          return (
            <Link key={path.id} href={href} className="panel p-4">
              <p className="text-xs text-gold">Path</p>
              <p className="font-display text-2xl">{path.title}</p>
              <p className="mt-2 text-sm leading-6">{path.summary}</p>
            </Link>
          );
        })}
      </div>
      <div className="mt-8 space-y-4">
        {modules.map((module) => {
          const items = lessonsInModule(module.id).filter((lesson) => filter === "all" || lesson.difficulty === filter);
          if (items.length === 0) return null;
          const done = moduleDone(data, module.id);
          return (
            <section key={module.id} className="panel p-5" style={doneCardStyle(done, color)}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-3xl">{module.number}. {module.title}</h2>
                {done ? <DoneMark color={color} label="Module complete" /> : <p className="text-sm text-muted">{module.level}</p>}
              </div>
              <p className="mt-2 leading-7">{module.summary}</p>
              <ol className="mt-4 space-y-2 text-sm">
                {items.map((lesson) => {
                  const finished = lessonDone(data, lesson.id);
                  const href = `/learn/${module.id}/${lesson.id}`;
                  const up = isNextLesson(href, nextHref);
                  return (
                    <li key={lesson.id}>
                      <Link className={`flex flex-wrap items-center gap-2 rounded-xl border border-transparent px-2 py-1 hover:border-line ${up ? "next-up" : ""}`} href={href} style={doneCardStyle(finished, color)}>
                        <span className="rounded-full border border-line px-2 py-0.5 text-xs">{difficultyLabel(lesson.difficulty)}</span>
                        <span className="underline">{lesson.title}</span>
                        {up ? <span className="text-xs text-gold">Next up</span> : null}
                        {finished ? <DoneMark color={color} /> : null}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
