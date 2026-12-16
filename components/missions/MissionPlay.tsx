"use client";

import { useState } from "react";
import Link from "next/link";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { primaryClass, secondaryClass } from "@/components/actions/Actions";
import { ChoiceOption } from "@/components/choices/ChoiceOption";
import { NextCue } from "@/components/guidance/NextCue";
import { choiceOptionClass, choiceVisual } from "@/lib/choices";
import { scoreMission, type Mission } from "@/content/missions";

export function MissionPlay({ mission }: { mission: Mission }) {
  const { data, update } = useAcademy();
  const saved = data.missions[mission.id];
  const [step, setStep] = useState(0);
  const [choices, setChoices] = useState<Record<string, string>>(saved?.choices ?? {});
  const [bank, setBank] = useState<string[]>(saved?.bank ?? []);
  const [outputAed, setOutputAed] = useState(saved ? String(saved.outputAed) : "");
  const [inputAed, setInputAed] = useState(saved ? String(saved.inputAed) : "");
  const [result, setResult] = useState<ReturnType<typeof scoreMission> | null>(saved?.completed ? scoreMission(mission, saved) : null);

  function toggleBank(id: string) {
    setBank((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function finish() {
    const scored = scoreMission(mission, {
      choices,
      bank,
      outputAed: Number(outputAed),
      inputAed: Number(inputAed),
    });
    setResult(scored);
    update((current) => ({
      ...current,
      missions: {
        ...current.missions,
        [mission.id]: {
          choices,
          bank,
          outputAed: Number(outputAed) || 0,
          inputAed: Number(inputAed) || 0,
          score: scored.score,
          total: scored.total,
          completed: true,
          at: new Date().toISOString(),
        },
      },
    }));
  }

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <p className="text-xs tracking-[0.16em] text-gold uppercase">{mission.difficulty} · {mission.place}</p>
      <h1 className="font-display text-5xl">{mission.title}</h1>
      <p className="leading-7">{mission.brief}</p>
      <p className="text-sm text-muted">{mission.companyName} · {mission.period}</p>
      <div className="flex gap-2 text-sm">
        {["Inbox", "Bank", "VAT"].map((label, index) => (
          <button key={label} type="button" className={`rounded-full border px-3 py-1 ${step === index ? "border-[#6e1d2b]" : "border-line"}`} onClick={() => setStep(index)}>{label}</button>
        ))}
      </div>
      {step === 0 ? (
        <div className="space-y-3">
          {mission.documents.map((doc) => (
            <section key={doc.id} className="panel p-4">
              <p className="text-xs text-gold">{doc.from}{doc.trap ? " · look twice" : ""}</p>
              <h2 className="font-display text-2xl">{doc.title}</h2>
              <p className="mt-2 leading-7">{doc.text}</p>
              <p className="mt-1 text-sm">{doc.amountLabel}</p>
              <div className="mt-3 space-y-2">
                <div role="radiogroup" aria-label={doc.title}>
                {doc.choices.map((choice) => {
                  const selected = choices[doc.id] === choice.id;
                  const verdict = result ? (choice.id === doc.answer ? "correct" : selected ? "incorrect" : null) : null;
                  return (
                    <div key={choice.id} className="mt-2">
                      <ChoiceOption label={choice.label} selected={selected} verdict={verdict} onSelect={() => { if (!result) setChoices((current) => ({ ...current, [doc.id]: choice.id })); }} />
                    </div>
                  );
                })}
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : null}
      {step === 1 ? (
        <section className="panel p-4">
          <h2 className="font-display text-3xl">Bank lines</h2>
          <p className="mt-2 text-sm leading-6">Tick a line only if it is already in the books.</p>
          <ul className="mt-3 space-y-2">
            {mission.bank.map((line) => (
              <li key={line.id}>
                <button
                  type="button"
                  aria-pressed={bank.includes(line.id)}
                  onClick={() => { if (!result) toggleBank(line.id); }}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2 text-left text-sm ${choiceOptionClass(choiceVisual({ selected: bank.includes(line.id), verdict: result ? (bank.includes(line.id) === line.inBooks ? (bank.includes(line.id) ? "correct" : null) : "incorrect") : null }))}`}
                >
                  <span aria-hidden="true" className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">{bank.includes(line.id) ? "✓" : ""}</span>
                  <span>{line.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {step === 2 ? (
        <section className="panel p-4">
          <h2 className="font-display text-3xl">VAT for the period</h2>
          <p className="mt-2 text-sm leading-6">Use 5% only where the document supports it. Dirhams, no fils.</p>
          <label className="mt-3 block text-sm">Output VAT
            <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" inputMode="decimal" value={outputAed} onChange={(event) => setOutputAed(event.target.value)} />
          </label>
          <label className="mt-3 block text-sm">Recoverable input VAT
            <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" inputMode="decimal" value={inputAed} onChange={(event) => setInputAed(event.target.value)} />
          </label>
          <NextCue cueKey="finish-mission"><button type="button" className={`${primaryClass} mt-4`} onClick={finish}>Finish</button></NextCue>
        </section>
      ) : null}
      {!result ? (
        <div className="flex flex-wrap gap-2">
          {step > 0 ? <button type="button" className={secondaryClass} onClick={() => setStep((current) => current - 1)}>Back</button> : null}
          {step < 2 ? (
            <NextCue cueKey={`mission-next-${step}`}>
              <button type="button" className={primaryClass} onClick={() => setStep((current) => current + 1)}>Next</button>
            </NextCue>
          ) : null}
        </div>
      ) : null}
      {result ? (
        <section className="panel p-5" aria-live="polite">
          <h2 className="font-display text-3xl">Score {result.score} of {result.total}</h2>
          <p className="mt-2 leading-7">Profit AED {mission.statements.profitAed.toLocaleString("en-US")}. Assets AED {mission.statements.assetsAed.toLocaleString("en-US")}. Liabilities AED {mission.statements.liabilitiesAed.toLocaleString("en-US")}. Equity AED {mission.statements.equityAed.toLocaleString("en-US")}.</p>
          <p className="mt-2 text-sm leading-6">{mission.statements.note}</p>
          {result.mistakes.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {result.mistakes.map((mistake) => <li key={mistake.id}>{mistake.why}</li>)}
            </ul>
          ) : <p className="mt-3 text-sm">Every mark matched the model answer.</p>}
          <p className="mt-3 text-sm text-muted">{saved ? "Saved with your progress." : "Saving with your progress."}</p>
          <Link className="mt-3 inline-block text-sm text-gold" href="/missions">All missions</Link>
        </section>
      ) : null}
    </article>
  );
}
