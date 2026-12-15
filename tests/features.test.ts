import { describe, expect, it } from "vitest";
import { MISSIONS, scoreMission } from "@/content/missions";
import { SCENARIOS, bestChoiceIds, maxScenarioScore, walkScenario } from "@/content/scenarios";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { SIGN_IN_LIMIT, rateDecision } from "@/lib/auth/rate";
import { foregroundOn, normalizeCompletionColor } from "@/lib/completion";
import { lessons, modules } from "@/lib/content/index";
import { listenScript } from "@/lib/listen/script";
import { PATHS } from "@/lib/paths";
import { lessonDone, moduleDone } from "@/lib/progress";
import { hasLearnerProgress, resolveFirstSignIn } from "@/lib/progress/sync";
import { emptyAcademyData } from "@/lib/storage/types";
import { GUEST_DAILY, LEARNER_DAILY, GLOBAL_DAILY, capDecision } from "@/lib/tutor/caps";
import { composeTutorReply } from "@/lib/tutor/reply";
import { groundQuestion } from "@/lib/tutor/ground";

describe("accounts and progress", () => {
  it("hashes a password and rejects a different one", () => {
    const stored = hashPassword("correct horse");
    expect(verifyPassword("correct horse", stored)).toBe(true);
    expect(verifyPassword("wrong horse", stored)).toBe(false);
  });

  it("blocks a burst of sign-in attempts", () => {
    const now = 1_000_000;
    const stamps = Array.from({ length: SIGN_IN_LIMIT.max }, (_, index) => now - index * 1000);
    expect(rateDecision(stamps, now, SIGN_IN_LIMIT.windowMs, SIGN_IN_LIMIT.max).allowed).toBe(false);
    expect(rateDecision(stamps.slice(0, 2), now, SIGN_IN_LIMIT.windowMs, SIGN_IN_LIMIT.max).allowed).toBe(true);
  });

  it("imports local progress on the first sign-in and keeps a server record after that", () => {
    const local = emptyAcademyData();
    local.completedLessons["m01-what-accounting-is"] = "2026-12-15T00:00:00.000Z";
    const first = resolveFirstSignIn(null, local);
    expect(first.write).toBe(true);
    expect(first.data.completedLessons["m01-what-accounting-is"]).toBeTruthy();
    const second = resolveFirstSignIn({ data: emptyAcademyData(), imported: true }, local);
    expect(second.write).toBe(false);
    expect(hasLearnerProgress(emptyAcademyData())).toBe(false);
  });
});

describe("tutor", () => {
  it("falls back to the course library when AI is off or the cap is spent", async () => {
    let called = false;
    const off = await composeTutorReply({
      question: "What is a designated zone?",
      beginner: false,
      role: "guest",
      personal: 0,
      global: 0,
      configured: false,
      complete: async () => { called = true; return "no"; },
    });
    expect(called).toBe(false);
    expect(off.mode).toBe("course-library");
    expect(off.answer.toLowerCase()).toContain("to be verified");
    expect(off.links.length).toBeGreaterThan(0);

    const capped = await composeTutorReply({
      question: "debit",
      beginner: true,
      role: "learner",
      personal: LEARNER_DAILY,
      global: 0,
      configured: true,
      complete: async () => { called = true; return "no"; },
    });
    expect(capped.mode).toBe("course-library");
    expect(called).toBe(false);
  });

  it("uses the model only inside the daily caps", async () => {
    expect(capDecision({ role: "guest", personal: GUEST_DAILY, global: 0 }).allowed).toBe(false);
    expect(capDecision({ role: "learner", personal: GUEST_DAILY, global: 0 }).allowed).toBe(true);
    expect(capDecision({ role: "learner", personal: 0, global: GLOBAL_DAILY }).allowed).toBe(false);
    const reply = await composeTutorReply({
      question: "What is VAT?",
      beginner: false,
      role: "learner",
      personal: 0,
      global: 0,
      configured: true,
      complete: async () => "The standard rate is 5%.",
    });
    expect(reply.mode).toBe("workers-ai");
    expect(reply.answer.startsWith("AI-generated general guidance")).toBe(true);
    expect(groundQuestion("designated zone").unverified.length).toBeGreaterThan(0);
  });
});

describe("levels, listen, stories and missions", () => {
  it("offers three paths and tags every lesson", () => {
    expect(PATHS.map((path) => path.id)).toEqual(["beginner", "owner", "advanced"]);
    expect(modules.some((module) => module.id === "m13")).toBe(true);
    for (const lesson of lessons) {
      const script = listenScript(lesson);
      expect(script.words).toBeGreaterThan(80);
      expect(script.words).toBeLessThan(700);
      expect(script.cards.length).toBeGreaterThan(2);
    }
    const advanced = PATHS.find((path) => path.id === "advanced");
    expect(advanced?.lessonIds).toContain("m13-separate-books");
  });

  it("keeps contrast on a light or dark completion colour", () => {
    expect(foregroundOn("#ffffff")).toBe("#1e1a17");
    expect(foregroundOn("#1d5c3d")).toBe("#fbf7f0");
    expect(normalizeCompletionColor("nope")).toBe("#1d5c3d");
  });

  it("scores the best story path above a weak one", () => {
    for (const scenario of SCENARIOS) {
      const best = walkScenario(scenario, bestChoiceIds(scenario));
      expect(best.score).toBe(maxScenarioScore(scenario));
      expect(best.best).toBe(true);
      const weak = walkScenario(scenario, ["not-a-choice"]);
      expect(weak.score).toBeLessThanOrEqual(best.score);
    }
  });

  it("balances each mission and marks the answer key", () => {
    expect(MISSIONS.map((mission) => mission.difficulty)).toEqual(["beginner", "intermediate", "advanced"]);
    for (const mission of MISSIONS) {
      expect(mission.statements.assetsAed).toBe(mission.statements.liabilitiesAed + mission.statements.equityAed);
      const perfect = scoreMission(mission, {
        choices: Object.fromEntries(mission.documents.map((doc) => [doc.id, doc.answer])),
        bank: mission.bank.filter((line) => line.inBooks).map((line) => line.id),
        outputAed: mission.vat.outputAed,
        inputAed: mission.vat.inputAed,
      });
      expect(perfect.score).toBe(perfect.total);
      expect(perfect.mistakes).toHaveLength(0);
    }
    const data = emptyAcademyData();
    data.completedLessons["m01-what-accounting-is"] = "2026-12-15";
    expect(lessonDone(data, "m01-what-accounting-is")).toBe(true);
    expect(moduleDone(data, "m01")).toBe(false);
  });
});
