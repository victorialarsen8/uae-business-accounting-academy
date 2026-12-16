"use client";

import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { CHART } from "@/lib/ledger/accounts";
import { LedgerError, balanceSheet, cashFlow, profitAndLoss, reversal, trialBalance, type JournalEntry } from "@/lib/ledger/engine";
import { formatAed } from "@/lib/money";
import { estimateCorporateTax } from "@/lib/calculators";
import { ChoiceOption } from "@/components/choices/ChoiceOption";
import { NextCue } from "@/components/guidance/NextCue";
import { choiceOptionClass } from "@/lib/choices";
import { COMPANIES, buildYear, choiceToEntry, type CompanyProfile, type SimChoice } from "@/lib/simulator/year";
import type { SimulatorSave } from "@/lib/storage/types";

export function Simulator() {
  const { data, update } = useAcademy();
  const [companyId, setCompanyId] = useState(COMPANIES[0]?.id ?? "");
  const company = COMPANIES.find((item) => item.id === companyId) ?? COMPANIES[0];
  const steps = company ? buildYear(company) : [];
  const saved = company ? data.simulator[company.id] : undefined;
  const run = saved ?? emptyRun();
  const step = steps[run.stepIndex];

  function save(next: SimulatorSave) {
    if (!company) return;
    update((current) => ({ ...current, simulator: { ...current.simulator, [company.id]: next } }));
  }

  function post(choice: SimChoice) {
    if (!step) return;
    const entry = choiceToEntry(choice, `${step.id}-${choice.id}-${run.entries.length}`, step.date);
    try {
      trialBalance([entry], CHART);
    } catch (error) {
      if (error instanceof LedgerError) {
        save({ ...run, mistakes: run.mistakes + 1 });
        setMessage(`${error.message} ${choice.consequence}`);
        return;
      }
      throw error;
    }
    const correct = choice.id === "correct";
    save({
      ...run,
      entries: [...run.entries, entry],
      stepIndex: correct ? run.stepIndex + 1 : run.stepIndex,
      correct: run.correct + (correct ? 1 : 0),
      mistakes: run.mistakes + (correct ? 0 : 1),
      completed: correct && run.stepIndex + 1 >= steps.length,
    });
    setMessage(correct ? choice.consequence : `${choice.consequence} The wrong entry is now in the books. You can reverse it.`);
  }

  function correctMistake() {
    if (!step) return;
    const last = run.entries[run.entries.length - 1];
    if (!last) return;
    const undo = reversal(last, `${last.id}-rev`, `Reverse: ${last.memo}`);
    const fixed = choiceToEntry(step.correct, `${step.id}-fix-${run.entries.length}`, step.date);
    save({
      ...run,
      entries: [...run.entries, undo, fixed],
      stepIndex: run.stepIndex + 1,
      corrected: run.corrected + 1,
      completed: run.stepIndex + 1 >= steps.length,
    });
    setMessage("Reversed, then posted the entry that matches the story. Profit and cash now follow the correction.");
  }

  const [entryId, setEntryId] = useState<string | null>(null);
  const [message, setMessage] = useState("Choose a company and post the first entry. Unbalanced entries are rejected. Balanced mistakes are allowed, and then explained.");
  const report = run.entries.length ? reportOf(run.entries) : null;

  if (!company) return null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs tracking-[0.18em] text-gold uppercase">A year that has to balance</p>
        <h1 className="font-display mt-2 text-5xl">Business simulator</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Every accepted entry is double entry. The statements at the bottom use the same engine as the tests. Nothing is filed with the FTA.</p>
      </header>
      <div className="grid gap-3 md:grid-cols-3">
        {COMPANIES.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === company.id} className={item.id === company.id ? `rounded-3xl p-4 text-left ${choiceOptionClass("selected")}` : "panel p-4 text-left"} onClick={() => { setCompanyId(item.id); setEntryId(null); setMessage("New company. Previous years stay on this device."); }}>
            <p className="text-xs text-gold">{item.place}</p>
            <p className="mt-1 font-medium">{item.name}</p>
            <p className="text-sm text-muted">{item.activity}</p>
          </button>
        ))}
      </div>
      <section className="panel p-5">
        <p className="text-sm text-muted">{company.licenceAuthority}</p>
        {company.freeZone ? <p className="mt-2 text-sm">This free-zone year still charges VAT. A licence is not an exemption, and this classroom does not assume a designated zone.</p> : null}
        {step ? (
          <>
            <p className="mt-3 text-xs text-gold">{step.date} · Step {run.stepIndex + 1} of {steps.length}</p>
            <h2 className="font-display text-3xl">{step.title}</h2>
            <p className="mt-2 leading-7">{step.story}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{step.why}</p>
            {run.entries.at(-1)?.id.startsWith(`${step.id}-`) && !run.entries.at(-1)?.id.includes("-correct-") && !run.entries.at(-1)?.id.includes("-fix-") ? (
              <button type="button" className="mt-4 rounded-full border border-line px-3 py-1 text-sm" onClick={correctMistake}>Reverse the last entry and post the correction</button>
            ) : (
              <>
                <div className="mt-4 space-y-2" role="radiogroup" aria-label="Journal choices">
                  {[step.correct, ...step.mistakes].map((choice) => (
                    <ChoiceOption key={choice.id} label={choice.label} selected={entryId === choice.id} onSelect={() => setEntryId(choice.id)} />
                  ))}
                </div>
                {entryId ? <NextCue cueKey={entryId}><button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={() => { const choice = [step.correct, ...step.mistakes].find((item) => item.id === entryId); if (choice) { post(choice); setEntryId(null); } }}>Post this entry</button></NextCue> : null}
              </>
            )}
          </>
        ) : (
          <p className="mt-3">You have walked the year. The statements below are the close. Erase data on the progress page to start again, or pick another company.</p>
        )}
        <p className="mt-4 text-sm leading-6">{message}</p>
      </section>
      {report ? <Report report={report} company={company} mistakes={run.mistakes} corrected={run.corrected} /> : null}
    </div>
  );
}

function emptyRun(): SimulatorSave {
  return { entries: [], stepIndex: 0, correct: 0, mistakes: 0, corrected: 0, completed: false };
}

function reportOf(entries: JournalEntry[]) {
  const trial = trialBalance(entries, CHART);
  const pnl = profitAndLoss(entries, CHART);
  const sheet = balanceSheet(entries, CHART);
  const flow = cashFlow(entries, CHART);
  return { trial, pnl, sheet, flow };
}

function Report({ report, company, mistakes, corrected }: { report: ReturnType<typeof reportOf>; company: CompanyProfile; mistakes: number; corrected: number }) {
  const tax = estimateCorporateTax({
    taxableIncomeAed: report.pnl.netIncomeFils / 100,
    revenueAed: company.salesStandardAed + company.salesZeroRatedAed,
    periodEnd: "2026-12-31",
    electSmallBusinessRelief: false,
    residentTaxablePerson: true,
    priorPeriodsWithinCap: true,
    memberOfLargeMneGroup: false,
    qualifyingFreeZonePerson: false,
    qualifyingIncomeAed: 0,
    nonQualifyingRevenueAed: 0,
    totalRevenueForDeMinimisAed: 0,
    deMinimisFailed: false,
  });
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="panel p-4">
        <h3 className="font-display text-2xl">Profit</h3>
        <p className="mt-2">Income {formatAed(report.pnl.totalIncomeFils)}</p>
        <p>Expenses {formatAed(report.pnl.totalExpenseFils)}</p>
        <p>Net {formatAed(report.pnl.netIncomeFils)}</p>
        <p className="mt-2 text-sm text-muted">Ordinary corporate tax estimate, with no Small Business Relief election: {formatAed(tax.taxFils)}. A free-zone 0% rate is not applied automatically.</p>
      </div>
      <div className="panel p-4">
        <h3 className="font-display text-2xl">Does it tie?</h3>
        <p className="mt-2">Trial balance {report.trial.balanced ? "matches" : "does not match"}: {formatAed(report.trial.totalDebitFils)}.</p>
        <p>Balance sheet {report.sheet.balanced ? "ties" : `is out by ${formatAed(report.sheet.imbalanceFils)}`}.</p>
        <p>Cash movement {formatAed(report.flow.netFils)}. The classified cash flow {report.flow.tiesToCash ? "agrees to the bank account" : "does not agree to the bank account"}.</p>
        <p className="mt-2 text-sm text-muted">Mistakes posted or rejected: {mistakes}. Corrections: {corrected}.</p>
      </div>
    </section>
  );
}
