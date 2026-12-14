"use client";

import { useMemo, useState } from "react";
import { FactList } from "@/components/content/Blocks";
import { facts } from "@/lib/content/index";
import { complianceCalendar } from "@/lib/compliance/calendar";

export function ComplianceCentre() {
  const [stagger, setStagger] = useState<0 | 1 | 2>(2);
  const [yearEnd, setYearEnd] = useState("2026-12-31");
  const items = useMemo(() => complianceCalendar(2026, stagger, yearEnd), [stagger, yearEnd]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="font-display text-5xl">UAE Compliance Centre</h1>
      <p className="leading-7">Every card shows its source, the date it took effect, and the day this edition was checked: 14 December 2026. Federal rules are not emirate rules. A free zone is marked as a free zone.</p>
      <section className="panel p-4">
        <h2 className="font-display text-3xl">Calendar</h2>
        <p className="mt-2 text-sm text-muted">VAT periods are three months ending on the date the FTA assigns. Pick the stagger that matches your EmaraTax account. Corporate tax uses your financial year end.</p>
        <label className="mt-3 block text-sm">VAT stagger
          <select className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={stagger} onChange={(event) => setStagger(Number(event.target.value) as 0 | 1 | 2)}>
            <option value={0}>Periods ending January, April, July, October</option>
            <option value={1}>Periods ending February, May, August, November</option>
            <option value={2}>Periods ending March, June, September, December</option>
          </select>
        </label>
        <label className="mt-3 block text-sm">Financial year end
          <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" type="date" value={yearEnd} onChange={(event) => setYearEnd(event.target.value)} />
        </label>
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <p className="text-xs text-gold">{item.date} · {item.kind}</p>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm leading-6">{item.detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-display text-3xl">Owner responsibilities</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6">
          <li>Register and file in the name of the company, not as a personal favour to the accountant.</li>
          <li>Keep records for the periods on the cards below. Where two official texts differ, keep the longer period until you confirm.</li>
          <li>Do not treat a free-zone licence as a VAT or corporate tax exemption.</li>
          <li>Related-party prices need an arm&apos;s length explanation.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-display text-3xl">Official starting points</h2>
        <ul className="mt-2 space-y-1 text-sm">
          <li><a className="text-gold underline" href="https://tax.gov.ae/">Federal Tax Authority</a></li>
          <li><a className="text-gold underline" href="https://mof.gov.ae/">Ministry of Finance</a></li>
          <li><a className="text-gold underline" href="https://uaelegislation.gov.ae/">UAE legislation</a></li>
          <li><a className="text-gold underline" href="https://u.ae/">u.ae</a></li>
          <li><a className="text-gold underline" href="https://www.rakez.com/">RAKEZ</a></li>
        </ul>
      </section>
      <FactList facts={facts} />
    </div>
  );
}
