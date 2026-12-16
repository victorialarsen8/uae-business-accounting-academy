"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { primaryClass, secondaryClass } from "@/components/actions/Actions";
import { Guide } from "@/components/guide/Guide";
import { GuidePicker } from "@/components/guide/GuidePicker";
import { NextCue } from "@/components/guidance/NextCue";
import { PATHS } from "@/lib/paths";
import { accountStartLabel, formatPathTime, pathMinutes } from "@/lib/welcome";

const STEPS = ["Hello", "Your path", "Your guide"] as const;

export function Welcome() {
  const router = useRouter();
  const { data, user, update } = useAcademy();
  const [step, setStep] = useState(0);
  const [pathId, setPathId] = useState<"beginner" | "owner" | "advanced">(data.pathId ?? "beginner");
  const name = user?.name || data.displayName || "there";
  const start = accountStartLabel({ ...data, pathId });

  function finish(href: string) {
    update((current) => ({ ...current, pathId, welcomed: true }));
    router.push(href);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Welcome</p>
      <div className="mt-3 flex gap-2" aria-label="Welcome steps">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`min-h-11 rounded-full px-3 text-sm ${index === step ? "bg-[#6e1d2b] text-[#fbf7f0]" : "border border-line"}`}
            aria-current={index === step ? "step" : undefined}
            onClick={() => setStep(index)}
          >
            {index + 1}. {label}
          </button>
        ))}
      </div>

      {step === 0 ? (
        <section className="mt-8">
          <Guide pose="introduce" say={`Welcome to The Financial Founder`} />
          <h1 className="font-display mt-6 text-5xl">Welcome to The Financial Founder</h1>
          <p className="mt-3 text-lg leading-8">Hello {name}. Three short choices, then you can open the first lesson.</p>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="mt-8">
          <h1 className="font-display text-5xl">Choose a path</h1>
          <p className="mt-3 leading-7 text-muted">Beginner is the recommended start if the words are new. You can change this later.</p>
          <div className="mt-5 grid gap-3">
            {PATHS.map((path) => {
              const selected = pathId === path.id;
              return (
                <button
                  key={path.id}
                  type="button"
                  aria-pressed={selected}
                  className={`min-h-12 rounded-2xl border p-4 text-left ${selected ? "border-[#6e1d2b] bg-[#6e1d2b] text-[#fbf7f0]" : "border-line bg-paper"}`}
                  onClick={() => setPathId(path.id as "beginner" | "owner" | "advanced")}
                >
                  <span className="block font-medium">{path.title}{path.id === "beginner" ? " · Recommended" : ""}</span>
                  <span className={`mt-1 block text-sm leading-6 ${selected ? "text-[#f3eee4]" : "text-muted"}`}>{path.summary}</span>
                  <span className={`mt-2 block text-xs ${selected ? "text-[#f3eee4]" : "text-gold"}`}>{formatPathTime(pathMinutes(path.id))}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-8 space-y-5">
          <h1 className="font-display text-5xl">Choose your guide</h1>
          <GuidePicker />
          <div className="flex flex-wrap gap-3">
            <NextCue cueKey={start.href}>
              <button type="button" className={primaryClass} onClick={() => finish(start.href)}>{start.label}</button>
            </NextCue>
            <Link href="/start" className={secondaryClass} onClick={() => update((current) => ({ ...current, pathId, welcomed: true }))}>Explore the course first</Link>
          </div>
        </section>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {step > 0 ? <button type="button" className={secondaryClass} onClick={() => setStep((current) => current - 1)}>Back</button> : null}
        {step < 2 ? <button type="button" className={primaryClass} onClick={() => setStep((current) => current + 1)}>Next</button> : null}
        <button type="button" className="min-h-12 px-3 text-sm text-muted underline" onClick={() => finish("/dashboard")}>Skip for now</button>
      </div>
    </div>
  );
}
