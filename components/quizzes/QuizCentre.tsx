"use client";

import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { ChoiceOption } from "@/components/choices/ChoiceOption";
import { NextCue } from "@/components/guidance/NextCue";
import { lessonsInModule, modules } from "@/lib/content/index";
import type { QuizQuestion } from "@/lib/content/types";

export function QuizCentre() {
  const { data, update } = useAcademy();
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "m01");
  const questions = lessonsInModule(moduleId).flatMap((lesson) => lesson.quiz.map((question) => ({ ...question, lessonId: lesson.id, lessonTitle: lesson.title })));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const question = questions[index];

  function restart(nextModule: string) {
    setModuleId(nextModule);
    setIndex(0);
    setSelected(null);
    setPicked(null);
    setCorrect(0);
    setFinished(false);
  }

  function choose(option: number) {
    if (picked !== null || !question) return;
    setSelected(option);
  }

  function reveal() {
    if (selected === null || picked !== null || !question) return;
    setPicked(selected);
    if (selected === question.answer) setCorrect((value) => value + 1);
  }

  function next() {
    if (!question || picked === null) return;
    if (index + 1 >= questions.length) {
      const score = correct;
      update((current) => ({
        ...current,
        quizResults: {
          ...current.quizResults,
          [`module-${moduleId}`]: { score, total: questions.length, at: new Date().toISOString() },
        },
      }));
      setFinished(true);
      return;
    }
    setIndex((value) => value + 1);
    setSelected(null);
    setPicked(null);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-5xl">Quizzes and assessments</h1>
      <p className="mt-3 text-sm leading-6 text-muted">These are the lesson questions gathered by module. Choose an answer, then check it. Scores stay in this browser. They do not create an accredited qualification.</p>
      <label className="mt-4 block text-sm">Module
        <select className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2" value={moduleId} onChange={(event) => restart(event.target.value)}>
          {modules.map((module) => <option key={module.id} value={module.id}>{module.number}. {module.title}</option>)}
        </select>
      </label>
      {finished ? <p className="panel mt-4 p-4">You scored {correct} out of {questions.length}. Saved on this device.</p> : null}
      {!finished && question ? <QuestionCard question={question} index={index} total={questions.length} selected={selected} picked={picked} onChoose={choose} onReveal={reveal} onNext={next} /> : null}
      <section className="mt-8">
        <h2 className="font-display text-3xl">Saved results</h2>
        <ul className="mt-2 text-sm">
          {Object.entries(data.quizResults).map(([id, result]) => (
            <li key={id}>{id}: {result.score}/{result.total}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function QuestionCard({ question, index, total, selected, picked, onChoose, onReveal, onNext }: { question: QuizQuestion & { lessonTitle: string }; index: number; total: number; selected: number | null; picked: number | null; onChoose: (option: number) => void; onReveal: () => void; onNext: () => void }) {
  return (
    <section className="panel mt-4 p-5">
      <p className="text-xs text-gold">{question.lessonTitle} · {index + 1}/{total}</p>
      <p className="mt-2 leading-7">{question.prompt}</p>
      <div className="mt-3 space-y-2" role="radiogroup" aria-label="Quiz answers">
        {question.choices.map((choice, choiceIndex) => (
          <ChoiceOption
            key={choice}
            label={choice}
            selected={(picked ?? selected) === choiceIndex}
            verdict={picked === null ? null : choiceIndex === question.answer ? "correct" : picked === choiceIndex ? "incorrect" : null}
            onSelect={() => onChoose(choiceIndex)}
          />
        ))}
      </div>
      {picked === null && selected !== null ? <NextCue cueKey={`${index}-${selected}`}><button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={onReveal}>Check answer</button></NextCue> : null}
      {picked !== null ? (
        <div className="mt-3">
          <p className={`text-sm leading-6 ${picked === question.answer ? "text-good" : "text-bad"}`}>
            {picked === question.answer ? "Correct." : `Better answer: ${question.choices[question.answer]}.`} {question.why}
          </p>
          <NextCue cueKey={`continue-${index}`}><button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={onNext}>Continue</button></NextCue>
        </div>
      ) : null}
    </section>
  );
}
