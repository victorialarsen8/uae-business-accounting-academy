import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildAdminReport, learnersToCsv, type CatalogueLesson, type RawLearner } from "@/lib/admin/report";

const catalogue: CatalogueLesson[] = [
  { id: "a1", moduleId: "m01", moduleTitle: "Intro", moduleNumber: 1 },
  { id: "a2", moduleId: "m01", moduleTitle: "Intro", moduleNumber: 1 },
  { id: "b1", moduleId: "m02", moduleTitle: "Structures", moduleNumber: 2 },
];

function learner(partial: Partial<RawLearner> & Pick<RawLearner, "id" | "email" | "name">): RawLearner {
  return {
    createdAt: "2026-12-10T08:00:00.000Z",
    lastActive: null,
    progressJson: null,
    tutorQuestions: 0,
    ...partial,
  };
}

describe("admin report", () => {
  const now = "2026-12-16T10:00:00.000Z";

  it("counts sign-ins, sign-ups, course progress and the module funnel", () => {
    const report = buildAdminReport({
      now,
      catalogue,
      learners: [
        learner({
          id: "1",
          name: "Amina Example",
          email: "amina.example@example.com",
          createdAt: "2026-12-15T06:00:00.000Z",
          lastActive: "2026-12-16T09:00:00.000Z",
          tutorQuestions: 3,
          progressJson: JSON.stringify({ completedLessons: { a1: "2026-12-15", a2: "2026-12-15" }, quizResults: {} }),
        }),
        learner({
          id: "2",
          name: "Omar Sample",
          email: "omar.sample@example.com",
          createdAt: "2026-11-01T06:00:00.000Z",
          progressJson: JSON.stringify({
            completedLessons: { a1: "2026-11-02", a2: "2026-11-02", b1: "2026-11-03" },
            quizResults: {},
          }),
        }),
      ],
      logins: [
        { userId: "1", at: "2026-12-16T09:00:00.000Z" },
        { userId: "1", at: "2026-12-16T11:00:00.000Z" },
        { userId: "2", at: "2026-12-01T09:00:00.000Z" },
      ],
      guests: [
        { guestId: "11111111-1111-4111-8111-111111111111", kind: "visit", at: "2026-12-16T08:00:00.000Z" },
        { guestId: "11111111-1111-4111-8111-111111111111", kind: "lesson", at: "2026-12-16T08:05:00.000Z" },
        { guestId: "22222222-2222-4222-8222-222222222222", kind: "visit", at: "2026-12-10T08:00:00.000Z" },
      ],
    });

    expect(report.totals.learners).toBe(2);
    expect(report.totals.signedInToday).toBe(1);
    expect(report.totals.signedIn7).toBe(1);
    expect(report.totals.signedIn30).toBe(2);
    expect(report.totals.signUpsThisWeek).toBe(1);
    expect(report.totals.finished).toBe(1);
    expect(report.totals.averagePercent).toBe(84);
    expect(report.guests.visitors30).toBe(2);
    expect(report.guests.lessonStarts30).toBe(1);
    expect(report.funnel).toEqual([
      { moduleNumber: 1, moduleTitle: "Intro", reached: 2, completed: 2 },
      { moduleNumber: 2, moduleTitle: "Structures", reached: 1, completed: 1 },
    ]);
    const amina = report.learners.find((row) => row.id === "1");
    expect(amina?.percent).toBe(67);
    expect(amina?.lessonLabel).toBe("Lesson 1 of 1");
    expect(amina?.moduleTitle).toBe("Structures");
    expect(amina?.modulesCompleted).toBe(1);
    expect(amina?.tutorQuestions).toBe(3);
    expect(report.signIns.find((day) => day.day === "2026-12-16")?.signIns).toBe(1);
  });

  it("exports a csv without dropping commas in names", () => {
    const csv = learnersToCsv([
      {
        id: "1",
        name: "Amina, Example",
        email: "amina.example@example.com",
        joined: "2026-12-15T06:00:00.000Z",
        lastActive: null,
        percent: 10,
        moduleNumber: 1,
        moduleTitle: "Intro",
        lessonNumber: 1,
        lessonCount: 2,
        lessonLabel: "Lesson 1 of 2",
        modulesCompleted: 0,
        tutorQuestions: 0,
      },
    ]);
    expect(csv.split("\n")[0]).toContain("Tutor questions");
    expect(csv).toContain('"Amina, Example"');
  });

  it("keeps the admin allowlist out of the repository", () => {
    const worker = readFileSync("cloudflare/data-worker.js", "utf8");
    const gate = worker.indexOf('if (op === "adminReport")');
    const check = worker.indexOf("if (!isAdmin(env, body.email)) return json({ ok: false }, 404);", gate);
    const users = worker.indexOf("FROM users", check);
    expect(gate).toBeGreaterThan(-1);
    expect(check).toBeGreaterThan(gate);
    expect(users).toBeGreaterThan(check);
    expect(worker).toContain("ADMIN_EMAILS");
    expect(worker).not.toContain("victoria@");
    expect(worker).toContain("login_events");
    expect(worker).toContain("guest_events");
    expect(readFileSync("app/admin/page.tsx", "utf8")).toContain("notFound");
    expect(readFileSync("components/shell/nav.ts", "utf8")).not.toContain("/admin");
  });
});
