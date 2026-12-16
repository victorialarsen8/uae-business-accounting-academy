"use client";

import Link from "next/link";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { CourseCta } from "@/components/actions/Actions";
import { doneCardStyle, DoneMark } from "@/components/completion/DoneMark";
import { ProgressBar } from "@/components/progress/ProgressBar";
import { lessons, lessonsInModule, modules } from "@/lib/content/index";
import { isNextLesson } from "@/lib/guidance";
import { moduleMinutes } from "@/lib/learn/intro";
import { courseProgressLabel, moduleCountLabel } from "@/lib/learn/flow";
import { courseSizeLabel } from "@/lib/learn/outline";
import { PATHS, difficultyLabel } from "@/lib/paths";
import { courseLessonProgress, lessonDone, moduleDone, moduleLessonProgress, recommendedLesson } from "@/lib/progress";

const FILTERS = ["all", "beginner", "intermediate", "advanced"] as const;

export function CourseCatalogue() {
  const { data } = useAcademy();
  const next = recommendedLesson(data);
  const nextHref = next?.href ?? null;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [openIds, setOpenIds] = useState<string[]>(() => {
    const moduleId = nextHref?.split("/")[2];
    return moduleId ? [moduleId] : [];
  });
  const color = data.completionColor;
  const progress = courseLessonProgress(data);
  const progressLabel = courseProgressLabel(progress.percent);

  function toggleModule(moduleId: string) {
    setOpenIds((current) => (current.includes(moduleId) ? current.filter((id) => id !== moduleId) : [...current, moduleId]));
  }

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Course</p>
      <h1 className="font-display mt-2 text-5xl">Learn accounting</h1>
      <p className="mt-3 text-sm leading-6">{courseSizeLabel()}</p>
      <div className="mt-4 max-w-xl">
        <ProgressBar percent={progress.percent} label={progressLabel} color={color} size="lg" />
      </div>
      <div className="mt-4"><CourseCta /></div>
      <p className="mt-4 max-w-2xl leading-7 text-muted">Open a module to see its lessons. Filter by level, or follow a path. A finished lesson picks up your completion colour and a tick.</p>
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
          const all = lessonsInModule(module.id);
          const items = all.filter((lesson) => filter === "all" || lesson.difficulty === filter);
          if (items.length === 0) return null;
          const done = moduleDone(data, module.id);
          const open = openIds.includes(module.id);
          const bar = moduleLessonProgress(data, module.id);
          return (
            <section key={module.id} className="panel p-5" style={doneCardStyle(done, color)}>
              <h2 className="font-display text-3xl">
                <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 text-left" aria-expanded={open} onClick={() => toggleModule(module.id)}>
                  <span>{module.number}. {module.title}</span>
                  <span className="flex items-center gap-2 text-sm font-sans font-normal">
                    <span className={done ? "" : "text-muted"}>{all.length} lessons · {moduleMinutes(module.id)} min</span>
                    {done ? <DoneMark color={color} label="Module complete" /> : <span aria-hidden="true">{open ? "▾" : "▸"}</span>}
                  </span>
                </button>
              </h2>
              <div className="mt-3 max-w-sm">
                <ProgressBar percent={bar.percent} label={moduleCountLabel(bar.done, bar.total)} color={color} size="slim" />
              </div>
              {open ? (
                <>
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
                            <span className="text-xs text-muted">{lesson.minutes} min</span>
                            {up ? <span className="text-xs text-gold">Next up</span> : null}
                            {finished ? <DoneMark color={color} /> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
