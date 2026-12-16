"use client";

import { useMemo, useState } from "react";
import type { AdminReport, LearnerRow } from "@/lib/admin/report";

type SortKey = "name" | "joined" | "lastActive" | "percent" | "module" | "modulesCompleted" | "tutorQuestions";

function formatWhen(iso: string | null): string {
  if (!iso) return "Not yet";
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "Not yet";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(time));
}

function compare(a: LearnerRow, b: LearnerRow, key: SortKey): number {
  if (key === "name") return a.name.localeCompare(b.name);
  if (key === "joined") return a.joined.localeCompare(b.joined);
  if (key === "lastActive") return (a.lastActive ?? "").localeCompare(b.lastActive ?? "");
  if (key === "percent") return a.percent - b.percent;
  if (key === "module") return a.moduleNumber - b.moduleNumber || a.lessonNumber - b.lessonNumber;
  if (key === "modulesCompleted") return a.modulesCompleted - b.modulesCompleted;
  return a.tutorQuestions - b.tutorQuestions;
}

export function AdminDashboard({ report }: { report: AdminReport }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("lastActive");
  const [sortDesc, setSortDesc] = useState(true);
  const maxSignIns = Math.max(1, ...report.signIns.map((day) => day.signIns));
  const maxFunnel = Math.max(1, ...report.funnel.map((step) => step.reached));
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = report.learners.filter((row) => !needle || `${row.name} ${row.email}`.toLowerCase().includes(needle));
    const sorted = [...filtered].sort((a, b) => compare(a, b, sortKey));
    return sortDesc ? sorted.reverse() : sorted;
  }, [query, report.learners, sortDesc, sortKey]);

  function sortBy(key: SortKey) {
    if (sortKey === key) setSortDesc((current) => !current);
    else {
      setSortKey(key);
      setSortDesc(key !== "name");
    }
  }

  const cards = [
    ["Registered learners", String(report.totals.learners)],
    ["Signed in today", String(report.totals.signedInToday)],
    ["Signed in, 7 days", String(report.totals.signedIn7)],
    ["Signed in, 30 days", String(report.totals.signedIn30)],
    ["New sign-ups this week", String(report.totals.signUpsThisWeek)],
    ["Average course", `${report.totals.averagePercent}%`],
    ["Finished the course", String(report.totals.finished)],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <p className="text-xs tracking-[0.22em] text-gold uppercase">The Financial Founder</p>
        <h1 className="font-display mt-2 text-4xl leading-none md:text-6xl">Admin</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Learners who have signed in. Times are Gulf Standard Time. Sign-ins are counted from the day this record began.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={label} className="panel p-4">
            <p className="text-xs tracking-[0.14em] text-gold uppercase">{label}</p>
            <p className="font-display mt-2 text-4xl">{value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="panel p-4">
          <h2 className="font-display text-3xl">Daily sign-ins</h2>
          <p className="mt-1 text-sm text-muted">Distinct learners, last 30 days.</p>
          <div className="mt-4 flex h-40 items-end gap-[3px]" role="img" aria-label="Daily sign-ins for the last 30 days">
            {report.signIns.map((day) => (
              <div key={day.day} className="flex h-full flex-1 flex-col justify-end" title={`${day.label}: ${day.signIns}`}>
                <div className="rounded-t bg-[#6e1d2b]" style={{ height: `${Math.max(day.signIns ? 8 : 0, (day.signIns / maxSignIns) * 100)}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[0.7rem] text-muted">
            <span>{report.signIns[0]?.label}</span>
            <span>{report.signIns[report.signIns.length - 1]?.label}</span>
          </div>
        </article>
        <article className="panel p-4">
          <h2 className="font-display text-3xl">Where people stop</h2>
          <p className="mt-1 text-sm text-muted">Gold is a learner who finished at least one lesson in the module. Burgundy is a learner who finished the module.</p>
          <ul className="mt-4 space-y-2">
            {report.funnel.map((step) => (
              <li key={step.moduleNumber}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{step.moduleNumber}. {step.moduleTitle}</span>
                  <span className="shrink-0 text-muted">{step.completed}/{step.reached}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-bg">
                  <div className="h-2 rounded-full bg-[#c6a15a]" style={{ width: `${(step.reached / maxFunnel) * 100}%` }} />
                </div>
                <div className="-mt-2 h-2 overflow-hidden rounded-full">
                  <div className="h-2 rounded-full bg-[#6e1d2b]" style={{ width: `${(step.completed / maxFunnel) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="panel p-4">
        <h2 className="font-display text-3xl">Guests</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Guests have not signed in. Progress for them stays in that browser. These counts use a random id stored on the device. No name, email or other personal data is kept.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <p><span className="block text-xs tracking-[0.14em] text-gold uppercase">Guest visits, 30 days</span><span className="font-display text-3xl">{report.guests.visitors30}</span></p>
          <p><span className="block text-xs tracking-[0.14em] text-gold uppercase">Guest lesson starts</span><span className="font-display text-3xl">{report.guests.lessonStarts30}</span></p>
          <p><span className="block text-xs tracking-[0.14em] text-gold uppercase">Guests who started a lesson</span><span className="font-display text-3xl">{report.guests.lessonGuests30}</span></p>
        </div>
      </section>

      <section className="panel p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl">Learners</h2>
            <p className="mt-1 text-sm text-muted">{rows.length} shown</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or email"
              aria-label="Search learners"
              className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none sm:w-64"
            />
            <a href="/api/admin/export" className="rounded-full bg-[#6e1d2b] px-4 py-2 text-center text-sm text-[#fbf7f0]">Export CSV</a>
          </div>
        </div>
        <ul className="mt-4 space-y-3 md:hidden">
          {rows.map((row) => (
            <li key={row.id} className="rounded-2xl border border-line p-3">
              <p className="font-medium">{row.name}</p>
              <p className="text-sm text-muted">{row.email}</p>
              <div className="mt-2 h-2 rounded-full bg-bg">
                <div className="h-2 rounded-full bg-[#6e1d2b]" style={{ width: `${row.percent}%` }} />
              </div>
              <p className="mt-1 text-sm">{row.percent}% · {row.moduleNumber}. {row.moduleTitle}</p>
              <p className="text-sm text-muted">{row.lessonLabel} · {row.modulesCompleted} modules done · {row.tutorQuestions} tutor questions</p>
              <p className="mt-1 text-xs text-muted">Joined {formatWhen(row.joined)} · Last active {formatWhen(row.lastActive)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs tracking-[0.08em] text-gold uppercase">
                <th className="py-2 pr-3"><button type="button" onClick={() => sortBy("name")}>Name</button></th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3"><button type="button" onClick={() => sortBy("joined")}>Joined</button></th>
                <th className="py-2 pr-3"><button type="button" onClick={() => sortBy("lastActive")}>Last active</button></th>
                <th className="py-2 pr-3"><button type="button" onClick={() => sortBy("percent")}>Course</button></th>
                <th className="py-2 pr-3"><button type="button" onClick={() => sortBy("module")}>Current</button></th>
                <th className="py-2 pr-3"><button type="button" onClick={() => sortBy("modulesCompleted")}>Modules</button></th>
                <th className="py-2"><button type="button" onClick={() => sortBy("tutorQuestions")}>Tutor</button></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line align-top">
                  <td className="py-3 pr-3 font-medium">{row.name}</td>
                  <td className="py-3 pr-3">{row.email}</td>
                  <td className="py-3 pr-3">{formatWhen(row.joined)}</td>
                  <td className="py-3 pr-3">{formatWhen(row.lastActive)}</td>
                  <td className="py-3 pr-3">
                    <div className="h-2 w-24 rounded-full bg-bg">
                      <div className="h-2 rounded-full bg-[#6e1d2b]" style={{ width: `${row.percent}%` }} />
                    </div>
                    <span className="text-xs text-muted">{row.percent}%</span>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="block">{row.moduleNumber}. {row.moduleTitle}</span>
                    <span className="text-xs text-muted">{row.lessonLabel}</span>
                  </td>
                  <td className="py-3 pr-3">{row.modulesCompleted}</td>
                  <td className="py-3">{row.tutorQuestions}</td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-muted">No learners match that search.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
