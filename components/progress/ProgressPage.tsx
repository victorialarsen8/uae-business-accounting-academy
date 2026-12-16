"use client";

import Link from "next/link";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { lessons, modules } from "@/lib/content/index";
import { courseProgressLabel } from "@/lib/learn/flow";
import { completionRatio, levelName, moduleCertificateReady, quizAverage } from "@/lib/progress";

export function ProgressPage() {
  const { data, update, reset } = useAcademy();
  const [confirmReset, setConfirmReset] = useState(false);
  const ratio = completionRatio(data);
  const average = quizAverage(data);

  async function certificate(moduleId: string) {
    const response = await fetch("/api/certificate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: data.displayName || "Learner", moduleId }),
    });
    if (!response.ok) return;
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `academy-${moduleId}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-5xl">Notes and progress</h1>
      <p className="text-sm leading-6 text-muted">On this device the key is uaa.v1. Sign in and the same progress follows the account. Certificates are not accredited.</p>
      <label className="block text-sm">Name on certificates
        <input className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2" value={data.displayName} onChange={(event) => update((current) => ({ ...current, displayName: event.target.value }))} />
      </label>
      <p className="text-sm leading-6">{ratio === 0 ? "Nothing saved yet. Start a lesson and your notes will collect here." : `${levelName(ratio)} · ${courseProgressLabel(Math.round(ratio * 100))} · quiz average ${average === null ? "not taken yet" : `${Math.round(average * 100)}%`}`}</p>
      <section>
        <h2 className="font-display text-3xl">Notebook</h2>
        <textarea className="mt-2 min-h-32 w-full rounded-2xl border border-line bg-paper p-3" value={data.notebook} onChange={(event) => update((current) => ({ ...current, notebook: event.target.value }))} placeholder="Questions for your accountant" />
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-3xl">Modules</h2>
        {modules.map((module) => {
          const ready = moduleCertificateReady(data, module.id);
          return (
            <div key={module.id} className="panel p-4">
              <p className="font-medium">{module.title}</p>
              <p className="text-sm text-muted">{ready ? "Quiz threshold met. The certificate is a personal record, not an accreditation." : "Finish every lesson quiz in this module at 70% or better to unlock the certificate."}</p>
              <button type="button" disabled={!ready} className="mt-2 rounded-full bg-[#6e1d2b] px-3 py-1 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => certificate(module.id)}>Download non-accredited certificate</button>
            </div>
          );
        })}
      </section>
      <section>
        <h2 className="font-display text-3xl">Lesson notes</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {Object.entries(data.notes).filter(([, note]) => note.trim()).map(([id, note]) => {
            const lesson = lessons.find((item) => item.id === id);
            return <li key={id}><Link className="underline" href={lesson ? `/learn/${lesson.moduleId}/${lesson.id}` : "/learn"}>{lesson?.title ?? id}</Link><p>{note}</p></li>;
          })}
        </ul>
      </section>
      <section>
        {confirmReset ? (
          <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => { reset(); setConfirmReset(false); }}>Confirm erase of academy data in this browser</button>
        ) : (
          <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setConfirmReset(true)}>Erase progress on this device</button>
        )}
      </section>
    </div>
  );
}
