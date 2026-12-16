import { existsSync, readFileSync, statSync } from "node:fs";
import { AUDIENCE_LINE, FOOTER_CREDIT, OWNER_ABOUT, OWNER_LINE, OWNER_NAME } from "@/lib/brand";
import { DEFAULT_GUIDE_ID, GUIDE_CHARACTERS } from "@/lib/characters";
import { sanitizeAcademyData } from "@/lib/progress/sync";
import { courseAction, courseProgressLabel, lessonCanComplete, lessonStepCaption, lessonStepLabel, lessonStepPercent, moduleAction, moduleCountLabel, moduleHeaderMeter, modulePositionLabel } from "@/lib/learn/flow";
import { scrollBehavior } from "@/lib/scroll";
import { accountStartLabel, emptyProgressCopy, firstLessonMinutes, formatPathTime, postAuthPath } from "@/lib/welcome";
import { questionsLeft } from "@/lib/tutor/allowance";
import { tutorPageContext } from "@/lib/tutor/page-context";
import { isNextLesson } from "@/lib/guidance";
import { DASHBOARD_PATH, isLandingPath } from "@/lib/routes";
import { NAV, navActive } from "@/components/shell/nav";
import { describe, expect, it } from "vitest";
import { MISSIONS, scoreMission } from "@/content/missions";
import { SCENARIOS, bestChoiceIds, maxScenarioScore, walkScenario } from "@/content/scenarios";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { SIGN_IN_LIMIT, rateDecision } from "@/lib/auth/rate";
import { foregroundOn, normalizeCompletionColor } from "@/lib/completion";
import { lessons, modules } from "@/lib/content/index";
import { choiceOptionClass, choiceVisual } from "@/lib/choices";
import { cardIndexAt } from "@/lib/listen/cues";
import { lessonObjectives, moduleMinutes, whyLine } from "@/lib/learn/intro";
import { LISTEN_SPEEDS } from "@/lib/listen/playback";
import { listenScript, listenScriptHash } from "@/lib/listen/script";
import { PATHS } from "@/lib/paths";
import { courseSize, courseSizeLabel, courseSizeModulesLead, courseSizeShort } from "@/lib/learn/outline";
import { courseLessonProgress, lessonDone, moduleDone } from "@/lib/progress";
import { hasLearnerProgress, resolveFirstSignIn } from "@/lib/progress/sync";
import { emptyAcademyData } from "@/lib/storage/types";
import { GUEST_DAILY, LEARNER_DAILY, GLOBAL_DAILY, capDecision } from "@/lib/tutor/caps";
import { composeTutorReply } from "@/lib/tutor/reply";
import { simplerPrompt } from "@/lib/tutor/simpler";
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

  it("rewrites the box, then the last answer, then the lesson", async () => {
    const draft = simplerPrompt({ draft: " Gross profit ", lastAnswer: "old answer", pageTitle: "Profit", pageExcerpt: "excerpt" });
    expect(draft.basis).toBe("draft");
    expect(draft.text).toContain("Gross profit");
    expect(draft.text.toLowerCase()).toContain("simpler words");
    expect(draft.text).toContain("AED");
    const answer = simplerPrompt({ draft: "  ", lastAnswer: "Net profit is revenue minus costs.", pageTitle: "Profit", pageExcerpt: "excerpt" });
    expect(answer.basis).toBe("answer");
    expect(answer.text).toContain("Net profit is revenue minus costs.");
    const lesson = simplerPrompt({ draft: "", lastAnswer: "", pageTitle: "Revenue, costs and profit", pageExcerpt: "Income earned, excluding VAT." });
    expect(lesson.basis).toBe("lesson");
    expect(lesson.text).toContain("Revenue, costs and profit");
    expect(lesson.text).toContain("Income earned, excluding VAT.");
    let called = false;
    const fallback = await composeTutorReply({
      question: lesson.text,
      beginner: true,
      role: "guest",
      personal: 0,
      global: 0,
      configured: false,
      complete: async () => { called = true; return "should not run"; },
    });
    expect(called).toBe(false);
    expect(fallback.mode).toBe("course-library");
    const live = await composeTutorReply({
      question: draft.text,
      beginner: true,
      role: "learner",
      personal: 0,
      global: 0,
      configured: true,
      page: { title: "Revenue, costs and profit", excerpt: "Income earned, excluding VAT." },
      complete: async () => "Gross profit is what is left after the direct cost. A cafe selling a AED 20 lunch with AED 8 of ingredients keeps AED 12.",
    });
    expect(live.mode).toBe("workers-ai");
    expect(live.answer).toContain("AED 12");
    const bubble = readFileSync("components/tutor/ChatBubble.tsx", "utf8");
    expect(bubble).not.toContain("disabled={busy || turns.length === 0}");
    expect(bubble).toContain("simplerPrompt");
    expect(bubble).toContain("chat-float chat-launcher fixed right-4 z-50 flex shrink-0 items-end justify-center bg-transparent p-0");
    expect(bubble).not.toContain("overflow-hidden rounded-full bg-[#6e1d2b]");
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
    const player = readFileSync("components/listen/ListenPlayer.tsx", "utf8");
    expect(LISTEN_SPEEDS).toEqual([0.75, 1, 1.25]);
    expect(player).toContain("LISTEN_SPEEDS");
    expect(player).toContain("{value}×");
    expect(player).toContain("times speed");
    expect(player).not.toContain("0.85");
    for (const lesson of lessons) {
      const closing = listenScript(lesson).cards.find((card) => card.title === "Before you go");
      expect(closing?.text, lesson.id).toContain(`Now try the Try it in step 4 of 5: ${lesson.exercise.prompt.trim()}`);
      expect(closing?.text, lesson.id).toContain("0.75 times speed button on the audio bar to hear it more slowly");
      const earlier = listenScript(lesson).cards.filter((card) => card.title !== "Before you go").map((card) => card.text).join(" ");
      expect(earlier, lesson.id).not.toMatch(/try the exercise|try this exercise|replay this more slowly|replay more slowly/i);
    }
  });

  it("introduces the course, each module and each lesson from material already in the course", () => {
    for (const course of modules) {
      const sentences = course.summary.split(/[.!?]/).filter((part) => part.trim().length > 0);
      expect(sentences.length, course.id).toBeGreaterThanOrEqual(2);
      expect(course.outcomes.length, course.id).toBeGreaterThanOrEqual(3);
      expect(course.outcomes.length, course.id).toBeLessThanOrEqual(5);
      expect(course.whyUae.length, course.id).toBeGreaterThan(40);
      expect(course.prerequisites.length, course.id).toBeGreaterThan(8);
      expect(moduleMinutes(course.id), course.id).toBeGreaterThan(0);
    }
    for (const lesson of lessons) {
      const objectives = lessonObjectives(lesson);
      expect(objectives.length, lesson.id).toBeGreaterThanOrEqual(2);
      expect(objectives.length, lesson.id).toBeLessThanOrEqual(4);
      expect(whyLine(lesson.whyItMatters).length, lesson.id).toBeGreaterThan(12);
    }
  });

  it("shows a selected choice before it is marked right or wrong", () => {
    expect(choiceVisual({ selected: false })).toBe("idle");
    expect(choiceVisual({ selected: true })).toBe("selected");
    expect(choiceOptionClass("selected")).toContain("bg-[#6e1d2b]");
    expect(choiceOptionClass("selected")).toContain("text-[#fbf7f0]");
    expect(choiceOptionClass("idle")).not.toContain("bg-[#6e1d2b]");
    expect(choiceVisual({ selected: true, verdict: "correct" })).toBe("correct");
    expect(choiceVisual({ selected: true, verdict: "incorrect" })).toBe("incorrect");
    expect(choiceOptionClass("correct")).not.toContain("bg-[#6e1d2b]");
    expect(choiceOptionClass("incorrect")).toContain("#8c2a2a");
    expect(choiceOptionClass("correct")).toContain("#1d5c3d");
  });

  it("keeps the marketing page at the root and the academy home on the dashboard", () => {
    expect(isLandingPath("/")).toBe(true);
    expect(isLandingPath("/dashboard")).toBe(false);
    expect(DASHBOARD_PATH).toBe("/dashboard");
    expect(NAV.find((item) => item.label === "My Dashboard")?.href).toBe("/dashboard");
    expect(NAV.find((item) => item.label === "About")?.href).toBe("/");
    expect(navActive("/dashboard", "/dashboard")).toBe(true);
    expect(navActive("/learn/m01", "/learn")).toBe(true);
    expect(navActive("/dashboard", "/")).toBe(false);
    expect(navActive("/", "/")).toBe(true);
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as { name: string; short_name: string; author: string };
    expect(manifest.name).toBe("The Financial Founder");
    expect(manifest.short_name).toBe("Financial Founder");
    expect(manifest.author).toBe(OWNER_NAME);
    const layout = readFileSync("app/layout.tsx", "utf8");
    expect(layout).toContain('title: "Financial Founder"');
    expect(layout).toContain("authors: [{ name: OWNER_NAME }]");
    expect(layout).toContain("creator: OWNER_NAME");
  });

  it("uses Victoria's audience line and names her as the owner", () => {
    expect(AUDIENCE_LINE).toBe("Built for founders, business owners and anyone who wants to master their numbers, from first bookkeeping entries to VAT and corporate tax in the UAE.");
    expect(OWNER_LINE).toBe("Academy owner: Victoria Larsen");
    expect(OWNER_ABOUT).toBe("The Financial Founder is owned by Victoria Larsen.");
    expect(FOOTER_CREDIT).toBe("© 2026 The Financial Founder · Academy owner: Victoria Larsen");
    for (const file of ["components/dashboard/Dashboard.tsx", "components/marketing/Landing.tsx", "components/learn/StartHere.tsx"]) {
      const source = readFileSync(file, "utf8");
      expect(source).toContain("AUDIENCE_LINE");
      expect(source).not.toContain("directors of operating companies");
      expect(source).not.toContain("Built for Victoria Larsen");
    }
    expect(readFileSync("components/marketing/Landing.tsx", "utf8")).toContain("FOOTER_CREDIT");
    expect(readFileSync("components/marketing/Landing.tsx", "utf8")).toContain("OWNER_ABOUT");
    expect(readFileSync("components/shell/AppShell.tsx", "utf8")).toContain("OWNER_LINE");
  });

  it("starts, continues and completes through one set of actions", () => {
    const fresh = emptyAcademyData();
    const beginner = PATHS.find((path) => path.id === "beginner");
    expect(beginner).toBeTruthy();
    expect(courseAction(fresh)).toEqual({ label: "Start course", href: `/learn/${lessons.find((lesson) => lesson.id === beginner?.lessonIds[0])?.moduleId}/${beginner?.lessonIds[0]}`, tone: "primary" });
    const started = { ...fresh, pathId: "advanced" as const, completedLessons: { [PATHS.find((path) => path.id === "advanced")!.lessonIds[0]]: "2026-12-16" } };
    expect(courseAction(started).label.startsWith("Continue · ")).toBe(true);
    expect(moduleAction(fresh, "m01").label).toBe("Start module");
    const moduleLessons = lessons.filter((lesson) => lesson.moduleId === "m01");
    const doneModule = { ...fresh, completedLessons: Object.fromEntries(moduleLessons.map((lesson) => [lesson.id, "2026-12-16"])) };
    expect(moduleAction(doneModule, "m01")).toMatchObject({ label: "Review module", tone: "review" });
    expect(lessonCanComplete(0, false)).toBe(true);
    expect(lessonCanComplete(3, false)).toBe(false);
    expect(lessonCanComplete(3, true)).toBe(true);
    expect(lessonStepLabel(1)).toBe("Step 2 of 5");
    expect(postAuthPath("sign-up", fresh)).toBe("/welcome");
    expect(postAuthPath("sign-in", fresh)).toBe("/welcome");
    expect(postAuthPath("sign-in", { ...fresh, welcomed: true })).toBe("/dashboard");
    const withProgress = { ...fresh, completedLessons: { "m01-what-accounting-is": "2026-12-16" } };
    expect(postAuthPath("sign-in", withProgress)).toBe("/dashboard");
    expect(postAuthPath("sign-up", withProgress)).toBe("/welcome");
    expect(accountStartLabel(fresh).label).toBe("Start course");
    expect(accountStartLabel(fresh).href).toBe("/learn/m01/m01-what-accounting-is");
    expect(accountStartLabel(withProgress).label.startsWith("Continue: ")).toBe(true);
    expect(firstLessonMinutes()).toBe(16);
    expect(emptyProgressCopy()).toContain("16 minutes");
    expect(readFileSync("app/account/page.tsx", "utf8")).toContain("Settings");
    expect(readFileSync("components/auth/AuthCard.tsx", "utf8")).toContain("postAuthPath");
    expect(lessonStepPercent(1, 5, true, false)).toBe(40);
    expect(lessonStepCaption(1, 5, true, false)).toBe("Step 2 of 5 · 40%");
    expect(lessonStepCaption(0, 5, false, false)).toBe("Not started");
    expect(courseProgressLabel(9)).toBe("Course progress · 9%");
    expect(courseProgressLabel(0)).toBe("Course progress · Not started");
    expect(courseProgressLabel(9)).not.toContain("45");
    expect(modulePositionLabel(2, 1, 3)).toBe("Module 2 · Lesson 1 of 3");
    expect(moduleCountLabel(1, 3)).toBe("1 of 3 lessons");
    expect(moduleCountLabel(0, 4)).toBe("Not started");
    const midway = moduleHeaderMeter({ lessonCount: 4, completedOthers: 1, lessonComplete: false, begun: true, stepIndex: 1, stepTotal: 5 });
    expect(midway.done).toBe(1);
    expect(midway.percent).toBe(Math.round(((1 + 2 / 5) / 4) * 100));
    expect(midway.livePercent).toBeGreaterThan(0);
    const half = moduleHeaderMeter({ lessonCount: 4, completedOthers: 2, lessonComplete: false, begun: false, stepIndex: 0, stepTotal: 5 });
    expect(half.percent).toBe(50);
    expect(scrollBehavior(true)).toBe("auto");
    expect(scrollBehavior(false)).toBe("smooth");
    expect(readFileSync("app/globals.css", "utf8")).toContain("scroll-margin-top: 4.75rem");
    expect(readFileSync("components/lesson/LessonView.tsx", "utf8")).toContain('aria-live="polite"');
    expect(readFileSync("components/brand/BrandLockup.tsx", "utf8")).toContain("UAE Business Accounting Academy");
    const layout = readFileSync("app/layout.tsx", "utf8");
    expect(layout).toContain("og-v2.png");
    expect(layout).toContain("https://uae-business-accounting-academy.vercel.app");
    expect(layout).toContain("The Financial Founder · UAE Business Accounting Academy");
    expect(layout).toContain('type: "website"');
    expect(readFileSync("app/page.tsx", "utf8")).toContain("/og-v2.png");
    const lockup = readFileSync("components/brand/BrandLockup.tsx", "utf8");
    expect(lockup.indexOf("The Financial Founder")).toBeLessThan(lockup.indexOf("UAE Business Accounting Academy"));
    expect(GUIDE_CHARACTERS[0].id).toBe(DEFAULT_GUIDE_ID);
    expect(GUIDE_CHARACTERS).toHaveLength(13);
    const size = courseSize();
    expect(size.moduleCount).toBe(modules.length);
    expect(size.lessonCount).toBe(lessons.length);
    expect(size.minutes).toBe(lessons.reduce((sum, lesson) => sum + lesson.minutes, 0));
    expect(courseSizeLabel(size)).toBe(`${size.moduleCount} modules · ${size.lessonCount} lessons · ${formatPathTime(size.minutes)}`);
    expect(courseSizeShort(size)).toBe(`${size.moduleCount} modules`);
    expect(courseSizeModulesLead(size)).toBe(`${size.moduleCount} modules · ${formatPathTime(size.minutes)}`);
    expect(courseSizeModulesLead(size)).not.toContain(String(size.lessonCount));
    expect(courseLessonProgress(emptyAcademyData())).toEqual({ done: 0, total: lessons.length, percent: 0 });
    expect(readFileSync("components/marketing/Landing.tsx", "utf8")).toContain("courseSizeModulesLead()");
    expect(readFileSync("components/progress/LessonHeaderProgress.tsx", "utf8")).toContain("courseProgressLabel");
    expect(readFileSync("components/progress/LessonHeaderProgress.tsx", "utf8")).not.toContain("of 45");
    expect(readFileSync("app/account/page.tsx", "utf8")).toContain("courseProgressLabel");
    expect(readFileSync("app/account/page.tsx", "utf8")).not.toContain("of ${course.total}");
    expect(readFileSync("components/marketing/Landing.tsx", "utf8")).not.toContain("Thirteen modules");
    expect(readFileSync("components/learn/CourseCatalogue.tsx", "utf8")).toContain("aria-expanded");
    expect(readFileSync("components/shell/AppShell.tsx", "utf8")).toContain("courseSizeShort()");
    const picker = readFileSync("components/guide/GuidePicker.tsx", "utf8");
    expect(picker).toContain("Pick the guide you'd like to learn with. You can change this anytime in Settings.");
    expect(picker).not.toContain("character.gender");
    expect(picker).not.toContain("More guides can be added later");
    expect(picker).toContain("grid-cols-2");
    expect(picker).toContain("aria-selected");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "founder-default")?.name).toBe("The Founder");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "female-black-straight-olive")?.name).toBe("The Diva");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "male-brown-light")?.name).toBe("The Entrepreneur");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "male-wavy-southasian")?.name).toBe("The Intellect");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "male-kandura")?.name).toBe("The Investor");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "male-kandura")?.description).toBe("White kandura");
    expect(picker).toContain("character.name");
    expect(picker).toContain("character.description");
    expect(picker).not.toContain("{character.description}</span>");
    expect(picker).toContain("You'll learn with");
    expect(picker).toContain("avatar@3x.webp");
    expect(picker).toContain("576w");
    expect(readFileSync("components/guide/Guide.tsx", "utf8")).toContain("avatar@3x.webp 576w");
    expect(readFileSync("components/tutor/ChatBubble.tsx", "utf8")).toContain("Ask {guide.name}");
    expect(GUIDE_CHARACTERS.find((character) => character.id === "female-hijab")?.poses).toEqual(["present"]);
    expect(GUIDE_CHARACTERS[0].poses).toEqual(["introduce", "teach", "calculate", "celebrate", "think", "complete"]);
    expect(sanitizeAcademyData({ guideId: "founder-default" }).guideId).toBe("founder-default");
    expect(sanitizeAcademyData({ guideId: "../nope" }).guideId).toBeUndefined();
    expect(readFileSync("components/guide/Guide.tsx", "utf8")).toContain("base.webp");
    expect(readFileSync("app/globals.css", "utf8")).toContain("guide-float");
    expect(readFileSync("app/globals.css", "utf8")).toContain(".guide-say");
    const lessonView = readFileSync("components/lesson/LessonView.tsx", "utf8");
    expect(lessonView).toContain("Start lesson");
    expect(lessonView).toContain("Complete lesson");
    expect(lessonView).toContain("Next lesson");
  });

  it("points at the next lesson and keeps the gold cue finite", () => {
    expect(isNextLesson("/learn/m01/m01-what-accounting-is", "/learn/m01/m01-what-accounting-is")).toBe(true);
    expect(isNextLesson("/learn/m01/m01-equation", "/learn/m01/m01-what-accounting-is")).toBe(false);
    expect(isNextLesson("/learn/m01/m01-what-accounting-is", null)).toBe(false);
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toContain("animation: gold-pulse 1.15s ease-out 3");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("animation: none");
  });

  it("keeps the chat on the page the student is reading and counts the daily allowance", () => {
    const page = tutorPageContext("/learn/m06/m06-what-vat-is");
    expect(page.title.toLowerCase()).toContain("vat");
    expect(page.starters.length).toBe(3);
    expect(page.excerpt.length).toBeGreaterThan(20);
    expect(questionsLeft("guest", 1, false)).toBe(4);
    expect(questionsLeft("guest", 1, true)).toBe(3);
    expect(questionsLeft("learner", 30, false)).toBe(0);
    expect(questionsLeft("guest", 5, true)).toBe(0);
  });

  it("follows the recorded recap by the spoken span, not by an even split", () => {
    const cues = [
      { title: "In a minute", start: 0, end: 4 },
      { title: "The idea", start: 4, end: 20 },
      { title: "Before you go", start: 20, end: 23 },
    ];
    expect(cardIndexAt(0, cues)).toBe(0);
    expect(cardIndexAt(3.9, cues)).toBe(0);
    expect(cardIndexAt(4, cues)).toBe(1);
    expect(cardIndexAt(19.9, cues)).toBe(1);
    expect(cardIndexAt(21, cues)).toBe(2);
    expect(cardIndexAt(30, cues)).toBe(2);
  });

  it("ships a Kokoro recap whose timings match every lesson script", () => {
    for (const lesson of lessons) {
      const script = listenScript(lesson);
      const mp3 = `public/audio/${lesson.id}.mp3`;
      const metaPath = `public/audio/${lesson.id}.json`;
      expect(existsSync(mp3), lesson.id).toBe(true);
      expect(statSync(mp3).size).toBeGreaterThan(8_000);
      const meta = JSON.parse(readFileSync(metaPath, "utf8")) as {
        model: string;
        voice: string;
        license: string;
        hash: string;
        cards: { title: string; start: number; end: number }[];
      };
      expect(meta.model).toBe("Kokoro-82M");
      expect(meta.voice).toBe("af_heart");
      expect(meta.license).toBe("Apache-2.0");
      expect(meta.hash).toBe(listenScriptHash(script.cards));
      expect(meta.cards.map((card) => card.title)).toEqual(script.cards.map((card) => card.title));
      expect(meta.cards[0].start).toBe(0);
      for (const card of meta.cards) expect(card.end).toBeGreaterThan(card.start);
      for (let index = 1; index < meta.cards.length; index += 1) {
        expect(meta.cards[index].start).toBeGreaterThanOrEqual(meta.cards[index - 1].start);
      }
    }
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
