"use client";

import Link from "next/link";
import { CourseCta, PathButton } from "@/components/actions/Actions";
import { Guide } from "@/components/guide/Guide";
import { GuidePicker } from "@/components/guide/GuidePicker";
import { AUDIENCE_LINE } from "@/lib/brand";
import { lessons, modules } from "@/lib/content/index";
import { moduleMinutes } from "@/lib/learn/intro";
import { courseSize } from "@/lib/learn/outline";
import { PATHS } from "@/lib/paths";

function pathStart(pathId: string): string {
  const path = PATHS.find((item) => item.id === pathId);
  const lesson = lessons.find((item) => item.id === path?.lessonIds[0]);
  return lesson ? `/learn/${lesson.moduleId}/${lesson.id}` : "/learn";
}

export function StartHere({ compact = false }: { compact?: boolean }) {
  const readingMinutes = modules.reduce((sum, module) => sum + moduleMinutes(module.id), 0);
  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs tracking-[0.18em] text-gold uppercase">Start here</p>
        <h1 className="font-display mt-2 text-5xl leading-none md:text-6xl">What you will learn, and where to begin</h1>
        <p className="mt-4 max-w-2xl leading-7 text-muted">
          The academy teaches the books of a UAE company: the accounting equation, documents, the three statements, VAT at 5%, corporate tax at 0% up to AED 375,000 and 9% above, and the group questions that come after that. It is educational. It does not file anything with the FTA.
        </p>
        <p className="mt-4 max-w-2xl leading-7">{AUDIENCE_LINE}</p>
        <Guide pose="introduce" say="Pick a path, then tap Start course." className="mt-6" />
        <div className="mt-6">
          <GuidePicker prompt />
        </div>
        <div className="mt-6">
          <CourseCta />
        </div>
      </header>

      {compact ? null : (
        <>
          <section className="panel p-5">
            <h2 className="font-display text-3xl">Who it is for</h2>
            <p className="mt-2 leading-7">{AUDIENCE_LINE}</p>
            <p className="mt-2 leading-7">That includes the mainland and free zones. You want to read the numbers, talk to a bookkeeper, and know which figures in this course are verified and which are still marked to be verified.</p>
          </section>
          <section>
            <h2 className="font-display text-3xl">How the {courseSize().moduleCount} modules are organised</h2>
            <p className="mt-2 max-w-2xl leading-7 text-muted">The early modules build the books. VAT and corporate tax come after you can read an invoice and a profit figure. Trading, payroll, ratios, controls and groups sit on that base. Lesson estimates add up to about {Math.round(readingMinutes / 60)} hours of reading. With the exercises, quizzes, Listen recaps, stories and missions, set aside about 20 to 25 hours.</p>
            <ol className="mt-4 space-y-2 text-sm">
              {modules.map((module) => (
                <li key={module.id}>
                  <Link className="underline" href={`/learn/${module.id}`}>{module.number}. {module.title}</Link>
                  <span className="text-muted"> · {module.level} · {moduleMinutes(module.id)} min</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="panel p-5">
            <h2 className="font-display text-3xl">How the rest of the academy works</h2>
            <ul className="mt-3 space-y-2 text-sm leading-6">
              <li>Progress stays in this browser until you sign in. The first sign-in imports it.</li>
              <li>A finished lesson, module or level takes your completion colour and a tick. Green is the default. The colour is not a score.</li>
              <li>The AI tutor answers from the lessons when it is configured, and from the course library when it is not. It is not a filing.</li>
              <li>Listen is a short recap on each lesson. A recorded file plays when one is there. Otherwise this device reads the script.</li>
              <li>Branching stories and case missions let you choose, then show the consequence. They use the same verified figures as the lessons.</li>
            </ul>
          </section>
        </>
      )}

      <section>
        <h2 className="font-display text-3xl">Choose a path</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {PATHS.map((path) => {
            const start = lessons.find((lesson) => lesson.id === path.lessonIds[0]);
            return (
              <article key={path.id} className="panel flex flex-col p-4">
                <p className="text-xs text-gold">{path.lessonIds.length} lessons</p>
                <h3 className="font-display text-2xl">{path.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6">{path.summary}</p>
                <p className="mt-3 text-sm text-muted">Start with {start?.title}.</p>
                <PathButton pathId={path.id as "beginner" | "owner" | "advanced"} href={pathStart(path.id)}>Start this path</PathButton>
              </article>
            );
          })}
        </div>
        {compact ? <p className="mt-4 text-sm"><Link className="text-gold" href="/start">Read the full introduction</Link></p> : null}
      </section>
    </div>
  );
}
