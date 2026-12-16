"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { reviewNumeric } from "@/lib/learn/numeric";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { primaryClass, secondaryClass } from "@/components/actions/Actions";
import { Guide } from "@/components/guide/Guide";
import { ChoiceOption } from "@/components/choices/ChoiceOption";
import { NextCue } from "@/components/guidance/NextCue";
import { FactList, VisualBlock } from "@/components/content/Blocks";
import { DoneMark, doneCardStyle } from "@/components/completion/DoneMark";
import { BankStatementNote, firstBankAccountParagraph } from "@/components/lesson/BankStatementNote";
import { VatRecoveryNote } from "@/components/lesson/VatRecoveryNote";
import { VatReturnFilingNote } from "@/components/lesson/VatReturnFilingNote";
import { GuestPulse } from "@/components/guests/GuestPulse";
import { ListenPlayer } from "@/components/listen/ListenPlayer";
import { LessonSimulation } from "@/components/simulations/Sims";
import { scenarioForModule } from "@/content/scenarios";
import { factsForLesson, getModule, lessonsInModule, nextLesson } from "@/lib/content/index";
import { LESSON_STEP_COUNT, courseProgressLabel, lessonCanComplete, lessonStepLabel, moduleHeaderMeter, modulePositionLabel } from "@/lib/learn/flow";
import type { GuidePose } from "@/lib/characters";
import { lessonObjectives, whyLine } from "@/lib/learn/intro";
import { difficultyLabel } from "@/lib/paths";
import { courseLessonProgress, lessonDone } from "@/lib/progress";
import { ProgressBar } from "@/components/progress/ProgressBar";
import { useReportLessonStep } from "@/components/progress/lessonStep";
import { prefersReducedMotion, revealTarget } from "@/lib/scroll";
import type { Lesson, LessonExercise, QuizQuestion } from "@/lib/content/types";

export function LessonView({ lesson }: { lesson: Lesson }) {
  const course = getModule(lesson.moduleId);
  const pulse = <GuestPulse kind="lesson" lessonId={lesson.id} />;
  const { data, update } = useAcademy();
  const recorded = Boolean(data.completedLessons[lesson.id]);
  const finished = lessonDone(data, lesson.id);
  const wasFinished = useRef(recorded);
  const [justDone, setJustDone] = useState(false);
  const [begun, setBegun] = useState(recorded);
  const [step, setStep] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState(Boolean(data.quizResults[lesson.id]));
  const [cue, setCue] = useState<{ pose: GuidePose; say?: string } | null>(null);
  const canComplete = lessonCanComplete(lesson.quiz.length, quizAnswered);
  useEffect(() => {
    if (!wasFinished.current && recorded) {
      setJustDone(true);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("next-lesson")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }
    wasFinished.current = recorded;
  }, [recorded]);
  function completeLesson() {
    if (!canComplete) return;
    update((current) => ({
      ...current,
      completedLessons: { ...current.completedLessons, [lesson.id]: current.completedLessons[lesson.id] ?? new Date().toISOString() },
    }));
  }
  const arrived = useRef(false);
  useEffect(() => {
    const target = document.getElementById(begun ? "lesson-step" : "lesson-title");
    if (!arrived.current) {
      arrived.current = true;
      revealTarget(document.getElementById("lesson-title"), prefersReducedMotion());
      return;
    }
    revealTarget(target, prefersReducedMotion());
  }, [step, begun, lesson.id]);
  const pose: GuidePose = cue?.pose ?? (recorded ? "complete" : !begun ? "introduce" : step === 3 ? "calculate" : "teach");
  const say = cue?.say ?? (!begun ? "Tap Start to begin" : recorded ? "Lesson complete." : undefined);

  function showStep(index: number) {
    return begun && step === index ? "space-y-8" : "hidden";
  }
  const story = scenarioForModule(lesson.moduleId);
  const bookmarked = data.bookmarks.includes(lesson.id);
  const note = data.notes[lesson.id] ?? "";
  const following = nextLesson(lesson);
  const moduleLessons = course ? lessonsInModule(course.id) : [];
  const lessonIndex = moduleLessons.findIndex((item) => item.id === lesson.id) + 1;
  const moduleMeter = moduleHeaderMeter({
    lessonCount: moduleLessons.length,
    completedOthers: moduleLessons.filter((item) => item.id !== lesson.id && lessonDone(data, item.id)).length,
    lessonComplete: recorded,
    begun,
    stepIndex: step,
    stepTotal: LESSON_STEP_COUNT,
  });
  const courseProgress = courseLessonProgress(data);
  useReportLessonStep({
    lessonId: lesson.id,
    moduleId: lesson.moduleId,
    moduleNumber: course?.number ?? 1,
    step,
    total: LESSON_STEP_COUNT,
    begun,
    complete: recorded,
  });

  return (
    <div className="lesson-stage">
    {pulse}
    <aside className="lesson-rail">
      <Guide layout="rail" pose={pose} say={say} />
    </aside>
    <article className="mx-auto min-w-0 max-w-3xl space-y-8 pb-28 md:pb-0">
      <header className={`rounded-3xl p-1 ${justDone ? "just-done" : ""}`} style={doneCardStyle(finished, data.completionColor)}>
        <p className="text-sm"><Link className="text-gold" href={course ? `/learn/${course.id}` : "/learn"}>{course ? `Back to ${course.title}` : "Back to lessons"}</Link></p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-xs tracking-[0.18em] text-gold uppercase">{course ? `Module ${course.number}` : "Lesson"} · {lesson.minutes} min</p>
          {course ? (
            <div className="w-full max-w-xs space-y-2">
              <ProgressBar percent={moduleMeter.percent} label={modulePositionLabel(course.number, lessonIndex, moduleLessons.length)} color={data.completionColor} />
              <p className="text-xs text-muted">{courseProgressLabel(courseProgress.percent)}</p>
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-line px-2 py-0.5 text-xs">{difficultyLabel(lesson.difficulty)}</span>
          {recorded || finished ? <DoneMark color={data.completionColor} /> : null}
        </div>
        <h1 id="lesson-title" tabIndex={-1} className="below-header font-display mt-2 text-4xl outline-none md:text-5xl">{lesson.title}</h1>
        <section className="mt-4 rounded-2xl border border-line bg-bg p-4">
          <p className="text-xs tracking-[0.14em] text-gold uppercase">By the end of this lesson you&apos;ll be able to</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6">
            {lessonObjectives(lesson).map((objective) => <li key={objective}>{objective}</li>)}
          </ul>
          <p className="mt-3 text-sm leading-6"><span className="text-gold">Why it matters. </span>{whyLine(lesson.whyItMatters)}</p>
        </section>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-line px-3 py-1 text-sm"
            onClick={() =>
              update((current) => ({
                ...current,
                bookmarks: bookmarked ? current.bookmarks.filter((id) => id !== lesson.id) : [...current.bookmarks, lesson.id],
              }))
            }
          >
            {bookmarked ? "Bookmarked" : "Bookmark"}
          </button>
          <Link href="/simulator" className="rounded-full border border-line px-3 py-1 text-sm">Open the simulator</Link>
        </div>
      </header>

      {!begun ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="lesson-hint"><Guide layout="hint" pose={pose} say={say} /></div>
          <NextCue cueKey={`start-${lesson.id}`}>
            <button type="button" className={primaryClass} onClick={() => setBegun(true)}>Start lesson</button>
          </NextCue>
        </div>
      ) : (
        <>
          <p id="lesson-step" tabIndex={-1} className="below-header text-xs tracking-[0.16em] text-gold uppercase outline-none">{lessonStepLabel(step, LESSON_STEP_COUNT)}</p>
          <p className="sr-only" aria-live="polite">{lessonStepLabel(step, LESSON_STEP_COUNT)}</p>
        </>
      )}

      <div className={showStep(0)}>
      <ListenPlayer key={lesson.id} lesson={lesson} />
      <LessonSimulation lessonId={lesson.id} />
      {story ? <p className="text-sm"><Link className="text-gold" href={`/scenarios/${story.id}`}>What would you do? {story.title}</Link></p> : null}

      <section className="space-y-3">
        <h2 className="font-display text-3xl">In plain English</h2>
        {lesson.plainEnglish.map((paragraph, index) => (
          <Fragment key={paragraph.slice(0, 40)}>
            <p className="leading-7">{paragraph}</p>
            {lesson.id === "m03-debits-credits" && index === firstBankAccountParagraph(lesson.plainEnglish) ? <BankStatementNote /> : null}
          </Fragment>
        ))}
      </section>
      </div>

      <div className={showStep(1)}>
      <section>
        <h2 className="font-display text-3xl">The words</h2>
        <dl className="mt-3 space-y-3">
          {lesson.terminology.map((item) => (
            <div key={item.term}>
              <dt className="font-medium">{item.term}</dt>
              <dd className="text-sm leading-6 text-muted">{item.definition}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel p-5">
        <h2 className="font-display text-3xl">Why it matters</h2>
        <p className="mt-2 leading-7">{lesson.whyItMatters}</p>
      </section>
      </div>

      <div className={showStep(2)}>
      <section>
        <h2 className="font-display text-3xl">Do it in order</h2>
        <ol className="mt-3 space-y-3">
          {lesson.steps.map((step, index) => (
            <li key={step.title} className="panel p-4">
              <p className="text-xs text-gold">Step {index + 1}</p>
              <p className="font-medium">{step.title}</p>
              <p className="mt-1 text-sm leading-6">{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel p-5">
        <p className="text-xs tracking-[0.16em] text-gold uppercase">{lesson.scenario.place}</p>
        <h2 className="font-display text-3xl">{lesson.scenario.title}</h2>
        <p className="mt-2 leading-7">{lesson.scenario.narrative}</p>
        <dl className="mt-4 grid gap-2 sm:grid-cols-2">
          {lesson.scenario.rows.map((row) => (
            <div key={row.label} className="rounded-xl bg-bg px-3 py-2">
              <dt className="text-xs text-muted">{row.label}</dt>
              <dd className="font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
        {lesson.id === "m03-debits-credits" ? <VatRecoveryNote /> : null}
      </section>

      <VisualBlock visual={lesson.visual} />
      {lesson.id === "m07-return-boxes" ? <VatReturnFilingNote /> : null}
      </div>

      <div className={showStep(3)}>
      <Exercise exercise={lesson.exercise} onCue={setCue} />

      <section>
        <h2 className="font-display text-3xl">Common mistakes</h2>
        <ul className="mt-3 space-y-3">
          {lesson.mistakes.map((mistake) => (
            <li key={mistake.title} className="panel p-4">
              <p className="font-medium">{mistake.title}</p>
              <p className="mt-1 text-sm leading-6">{mistake.detail}</p>
            </li>
          ))}
        </ul>
      </section>
      </div>

      <div className={showStep(4)}>
      <Quiz lessonId={lesson.id} questions={lesson.quiz} onAnswered={() => setQuizAnswered(true)} onCue={setCue} />

      <section>
        <h2 className="font-display text-3xl">Take with you</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
          {lesson.takeaways.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-3xl">Sourced facts used here</h2>
        <div className="mt-3">
          {lesson.factIds.length === 0 ? <p className="text-sm text-muted">This lesson is accounting craft. It does not state a tax rate.</p> : <FactList facts={factsForLesson(lesson)} />}
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl">Your note</h2>
        <textarea
          value={note}
          onChange={(event) => update((current) => ({ ...current, notes: { ...current.notes, [lesson.id]: event.target.value } }))}
          className="mt-3 min-h-28 w-full rounded-2xl border border-line bg-paper p-3"
          placeholder="What will you ask your accountant?"
        />
      </section>
      </div>

      {begun ? (
        <div className="fixed inset-x-0 bottom-0 z-40 flex flex-wrap items-center gap-2 border-t border-line bg-paper px-4 py-3 md:static md:z-auto md:mr-96 md:border-0 md:bg-transparent md:px-0">
          {step > 0 ? <button type="button" className={secondaryClass} onClick={() => setStep((current) => current - 1)}>Back</button> : null}
          {step < LESSON_STEP_COUNT - 1 ? (
            <NextCue cueKey={`next-${lesson.id}-${step}`}>
              <button type="button" className={primaryClass} onClick={() => setStep((current) => current + 1)}>Next</button>
            </NextCue>
          ) : recorded ? (
            <>
              {following ? (
                <NextCue cueKey={following.id}>
                  <Link id="next-lesson" href={`/learn/${following.moduleId}/${following.id}`} className={primaryClass}>Next lesson</Link>
                </NextCue>
              ) : null}
              <Link href={`/learn/${lesson.moduleId}`} className={secondaryClass}>Back to module</Link>
            </>
          ) : (
            <>
              {canComplete ? (
                <NextCue cueKey={`complete-${lesson.id}`}>
                  <button type="button" className={primaryClass} onClick={completeLesson}>Complete lesson</button>
                </NextCue>
              ) : (
                <button type="button" className={primaryClass} disabled>Complete lesson</button>
              )}
              {!canComplete ? <p className="w-full text-xs text-muted">Answer the quiz, then complete the lesson.</p> : null}
            </>
          )}
        </div>
      ) : null}
      {say ? null : <ScrollCue />}
    </article>
    </div>
  );
}

function ScrollCue() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => setShow(document.documentElement.scrollHeight > window.innerHeight + 160 && window.scrollY < 32);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  if (!show) return null;
  return <p className="scroll-cue pointer-events-none fixed left-1/2 z-20 -translate-x-1/2 text-xs text-gold">More below</p>;
}

function Exercise({ exercise, onCue }: { exercise: LessonExercise; onCue: (cue: { pose: GuidePose; say?: string }) => void }) {
  const amountRef = useRef<HTMLInputElement>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [amount, setAmount] = useState("");
  const [sides, setSides] = useState<Record<number, string>>({});
  const [numericPhase, setNumericPhase] = useState<"idle" | "hint" | "answer" | "correct">("idle");
  const [numericHint, setNumericHint] = useState("");
  const [wrongAttempts, setWrongAttempts] = useState(0);
  let feedback: string | null = null;
  let ok = false;
  useEffect(() => {
    if (!feedback) return;
    onCue({ pose: ok ? "celebrate" : "think", say: ok ? "That holds." : "Let's check that." });
  }, [feedback, ok, onCue]);
  useEffect(() => {
    if (exercise.type !== "numeric" || numericPhase === "idle") return;
    if (numericPhase === "hint") {
      amountRef.current?.focus();
      amountRef.current?.select();
    }
    onCue({
      pose: numericPhase === "correct" ? "celebrate" : "think",
      say: numericPhase === "correct" ? "That holds." : numericPhase === "hint" ? "Close! Here's a hint." : "Here's the worked answer.",
    });
  }, [numericPhase, exercise.type, onCue]);
  if (exercise.type === "choice" && checked && choice !== null) {
    ok = choice === exercise.answer;
    feedback = exercise.why;
  }
  if (exercise.type === "journal" && Object.keys(sides).length === exercise.lines.length) {
    ok = exercise.lines.every((line, index) => sides[index] === line.side);
    feedback = exercise.why;
  }

  return (
    <section className="panel p-5">
      <h2 className="font-display text-3xl">Try it</h2>
      {"facts" in exercise && exercise.facts?.length ? (
        <div className="mt-3 rounded-2xl border border-line bg-bg p-3">
          <p className="text-xs tracking-[0.14em] text-gold uppercase">Scenario</p>
          <dl className="mt-2 grid gap-2 sm:grid-cols-2">
            {exercise.facts.map((fact) => (
              <div key={fact.label} className="rounded-xl bg-paper px-3 py-2">
                <dt className="text-xs text-muted">{fact.label}</dt>
                <dd className="font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      <p className="mt-2 leading-7">{exercise.prompt}</p>
      {exercise.type === "choice" ? (
        <div>
          <div className="mt-3 space-y-2" role="radiogroup" aria-label="Choose an answer">
          {exercise.choices.map((option, index) => (
            <ChoiceOption
              key={option}
              label={option}
              selected={choice === index}
              verdict={checked ? (index === exercise.answer ? "correct" : choice === index ? "incorrect" : null) : null}
              onSelect={() => { if (!checked) setChoice(index); }}
            />
          ))}
          </div>
          {choice !== null && !checked ? <NextCue cueKey={String(choice)}><button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={() => setChecked(true)}>Check</button></NextCue> : null}
        </div>
      ) : null}
      {exercise.type === "numeric" ? (
        <div className="mt-3">
          <label className="block text-sm" htmlFor="try-it-amount">Your figure
            <input id="try-it-amount" ref={amountRef} value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" placeholder="Enter amount in AED" />
          </label>
          {numericPhase !== "correct" && numericPhase !== "answer" ? (
            <button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0] disabled:opacity-40" disabled={!amount.trim()} onClick={() => {
              const result = reviewNumeric({
                raw: amount,
                answerAed: exercise.answerAed,
                toleranceAed: exercise.toleranceAed,
                priorWrongAttempts: wrongAttempts,
                commonMistakes: exercise.commonMistakes,
              });
              if (result.phase === "correct") {
                setNumericPhase("correct");
                return;
              }
              setWrongAttempts((current) => current + 1);
              if (result.phase === "hint") {
                setNumericHint(result.hint);
                setNumericPhase("hint");
                return;
              }
              setNumericPhase("answer");
            }}>Check</button>
          ) : null}
          <div className="mt-3" aria-live="polite" aria-atomic="true">
            {numericPhase === "hint" ? (
              <div className="rounded-2xl border border-[#8d6b32] bg-[#f3eee4] p-4">
                <Guide layout="hint" pose="think" say="Close! Here's a hint." />
                <p className="mt-2 text-sm leading-6"><span className="text-gold">Hint. </span>{numericHint}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={() => { amountRef.current?.focus(); amountRef.current?.select(); }}>Try again</button>
                  <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => setNumericPhase("answer")}>Show the answer</button>
                </div>
              </div>
            ) : null}
            {numericPhase === "correct" ? (
              <div>
                <Guide layout="hint" pose="celebrate" say="That holds." />
                <p className="mt-2 text-sm leading-6 text-good"><span aria-hidden="true">✓ </span>That holds. {exercise.why}</p>
              </div>
            ) : null}
            {numericPhase === "answer" ? (
              <div className="rounded-2xl border border-[#8d6b32] bg-[#f3eee4] p-4">
                <Guide layout="hint" pose="think" say="Here's the worked answer." />
                <p className="mt-2 text-sm leading-6"><span className="text-gold">Worked answer. </span>AED {exercise.answerAed.toLocaleString("en-US")}. {exercise.why}</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      {exercise.type === "journal" ? (
        <div className="mt-3 space-y-2">
          {exercise.lines.map((line, index) => (
            <div key={`${line.account}-${line.amountAed}`} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="min-w-40">{line.account}</span>
              <span>AED {line.amountAed.toLocaleString("en-US")}</span>
              <select className="rounded-lg border border-line bg-bg px-2 py-1" value={sides[index] ?? ""} onChange={(event) => setSides((current) => ({ ...current, [index]: event.target.value }))}>
                <option value="">Debit or credit?</option>
                <option value="debit">Debit</option>
                <option value="credit">Credit</option>
              </select>
            </div>
          ))}
        </div>
      ) : null}
      {feedback ? (
        <div className="mt-3">
          <Guide layout="hint" pose={ok ? "celebrate" : "think"} say={ok ? "That holds." : "Let's check that."} />
          <p className={`mt-2 text-sm leading-6 ${ok ? "text-good" : "text-bad"}`}>{ok ? "That holds." : "Not yet."} {feedback}</p>
        </div>
      ) : null}
    </section>
  );
}

function Quiz({ lessonId, questions, onAnswered, onCue }: { lessonId: string; questions: QuizQuestion[]; onAnswered: () => void; onCue: (cue: { pose: GuidePose; say?: string }) => void }) {
  const { update } = useAcademy();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const question = questions[index];

  function choose(option: number) {
    if (picked !== null || !question) return;
    setSelected(option);
  }

  function reveal() {
    if (selected === null || picked !== null || !question) return;
    setPicked(selected);
    if (selected === question.answer) setScore((current) => current + 1);
  }

  useEffect(() => {
    const heading = document.getElementById("quiz-heading");
    if (!heading || heading.offsetParent === null) return;
    revealTarget(heading, prefersReducedMotion());
  }, [index]);

  useEffect(() => {
    if (picked === null || !question) return;
    onCue({ pose: picked === question.answer ? "celebrate" : "think", say: picked === question.answer ? "That's the one." : "Let's check that." });
  }, [picked, question, onCue]);

  function next() {
    if (!question || picked === null) return;
    if (index + 1 >= questions.length) {
      update((current) => ({
        ...current,
        quizResults: { ...current.quizResults, [lessonId]: { score, total: questions.length, at: new Date().toISOString() } },
      }));
      onAnswered();
      setDone(true);
      return;
    }
    setIndex((current) => current + 1);
    setSelected(null);
    setPicked(null);
  }

  if (done) {
    return (
      <section className="panel p-5">
        <h2 className="font-display text-3xl">Quiz saved</h2>
        <p className="mt-2">You scored {score} out of {questions.length}. You can complete the lesson now.</p>
      </section>
    );
  }

  if (!question) return null;

  return (
    <section className="panel p-5">
      <h2 id="quiz-heading" tabIndex={-1} className="below-header font-display text-3xl outline-none">A short quiz</h2>
      <p className="mt-1 text-xs text-muted">Question {index + 1} of {questions.length}</p>
      <p className="mt-3 leading-7">{question.prompt}</p>
      <div className="mt-3 space-y-2" role="radiogroup" aria-label="Quiz answers">
        {question.choices.map((option, optionIndex) => (
          <ChoiceOption
            key={option}
            label={option}
            selected={(picked ?? selected) === optionIndex}
            verdict={picked === null ? null : optionIndex === question.answer ? "correct" : picked === optionIndex ? "incorrect" : null}
            onSelect={() => choose(optionIndex)}
          />
        ))}
      </div>
      {picked === null && selected !== null ? <NextCue cueKey={`${index}-${selected}`}><button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={reveal}>Check answer</button></NextCue> : null}
      {picked !== null ? (
        <div className="mt-3">
          <Guide layout="hint" pose={picked === question.answer ? "celebrate" : "think"} say={picked === question.answer ? "That's the one." : "Let's check that."} />
          <p className={`mt-2 text-sm leading-6 ${picked === question.answer ? "text-good" : "text-bad"}`}>
            {picked === question.answer ? "Correct." : `The better answer is: ${question.choices[question.answer]}`} {question.why}
          </p>
          <button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={next}>
            {index + 1 === questions.length ? "Save score" : "Next question"}
          </button>
        </div>
      ) : null}
    </section>
  );
}
