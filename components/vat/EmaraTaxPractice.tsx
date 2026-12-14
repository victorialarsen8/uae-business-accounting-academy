"use client";

import { useState } from "react";
import { EMIRATES, calculateVatReturn, emptyVatReturn, type EmirateId, type VatReturnInput } from "@/lib/vat/return";
import { formatAed } from "@/lib/money";

export function EmaraTaxPractice() {
  const [input, setInput] = useState<VatReturnInput>(() => {
    const seed = emptyVatReturn();
    seed.standardRated.dubai = { amountAed: 200000, vatAed: 10000 };
    seed.standardRated.rak = { amountAed: 20000, vatAed: 1000 };
    seed.reverseChargeAmountAed = 30000;
    seed.reverseChargeVatAed = 1500;
    seed.standardExpensesAmountAed = 80000;
    seed.standardExpensesVatAed = 4000;
    seed.reverseChargeRecoverableAmountAed = 30000;
    seed.reverseChargeRecoverableVatAed = 1500;
    return seed;
  });
  const result = calculateVatReturn(input);

  function setEmirate(id: EmirateId, key: "amountAed" | "vatAed", value: number) {
    setInput((current) => ({
      ...current,
      standardRated: { ...current.standardRated, [id]: { ...current.standardRated[id], [key]: value } },
    }));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="rounded-2xl border border-[#8c2a2a] bg-paper p-4 text-sm leading-6">
        Classroom only. This screen is not EmaraTax, it does not use your TRN, and it does not submit a return to the Federal Tax Authority. The boxes follow the FTA VAT Returns User Guide of August 2021. If the live form differs, the live form wins.
      </div>
      <h1 className="font-display text-5xl">VAT return practice</h1>
      <p className="text-sm text-muted">The sample is a Dubai and Ras Al Khaimah mix. Change any figure. The net is recalculated here and nowhere else.</p>
      <div className="panel p-4">
        <h2 className="font-medium">Box 1 — standard-rated supplies by emirate</h2>
        <div className="mt-3 space-y-2">
          {EMIRATES.map((emirate) => (
            <div key={emirate.id} className="grid gap-2 sm:grid-cols-[10rem_1fr_1fr]">
              <span className="text-sm">{emirate.label}</span>
              <NumberField label="Net AED" value={input.standardRated[emirate.id].amountAed} onChange={(value) => setEmirate(emirate.id, "amountAed", value)} />
              <NumberField label="VAT AED" value={input.standardRated[emirate.id].vatAed} onChange={(value) => setEmirate(emirate.id, "vatAed", value)} />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <NumberField label="Box 3 reverse charge, net" value={input.reverseChargeAmountAed} onChange={(value) => setInput({ ...input, reverseChargeAmountAed: value })} />
        <NumberField label="Box 3 VAT" value={input.reverseChargeVatAed} onChange={(value) => setInput({ ...input, reverseChargeVatAed: value })} />
        <NumberField label="Box 4 zero-rated net" value={input.zeroRatedAed} onChange={(value) => setInput({ ...input, zeroRatedAed: value })} />
        <NumberField label="Box 5 exempt net" value={input.exemptAed} onChange={(value) => setInput({ ...input, exemptAed: value })} />
        <NumberField label="Box 6 imports, net" value={input.importsAmountAed} onChange={(value) => setInput({ ...input, importsAmountAed: value })} />
        <NumberField label="Box 6 import VAT" value={input.importsVatAed} onChange={(value) => setInput({ ...input, importsVatAed: value })} />
        <NumberField label="Box 9 expenses, net" value={input.standardExpensesAmountAed} onChange={(value) => setInput({ ...input, standardExpensesAmountAed: value })} />
        <NumberField label="Box 9 recoverable VAT" value={input.standardExpensesVatAed} onChange={(value) => setInput({ ...input, standardExpensesVatAed: value })} />
        <NumberField label="Box 10 reverse charge recovered, net" value={input.reverseChargeRecoverableAmountAed} onChange={(value) => setInput({ ...input, reverseChargeRecoverableAmountAed: value })} />
        <NumberField label="Box 10 recoverable VAT" value={input.reverseChargeRecoverableVatAed} onChange={(value) => setInput({ ...input, reverseChargeRecoverableVatAed: value })} />
      </div>
      <section className="panel p-4">
        <p>Due tax {formatAed(result.outputVatFils)}</p>
        <p>Recoverable tax {formatAed(result.recoverableVatFils)}</p>
        <p className="mt-2 text-lg">{result.payableFils >= 0 ? "Classroom payable" : "Classroom refund position"} {formatAed(Math.abs(result.payableFils))}</p>
        {result.warnings.map((warning) => <p key={warning} className="mt-2 text-sm text-bad">{warning}</p>)}
      </section>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block text-sm">
      {label}
      <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
