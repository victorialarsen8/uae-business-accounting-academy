"use client";

import { useMemo, useState, type ReactNode } from "react";
import { RATES } from "@/lib/money";
import { COMPANIES } from "@/lib/simulator/year";
import { cashPath } from "@/lib/simulator/cash-path";

function Shell({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  return (
    <section className="panel p-5" aria-label={title}>
      <p className="text-xs tracking-[0.16em] text-gold uppercase">Try it with your hands</p>
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{caption}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function VatFlow() {
  const [step, setStep] = useState(0);
  const steps = [
    { title: "Supplier", text: "The supplier charges the business AED 100,000 plus AED 5,000 VAT. That AED 5,000 is input VAT." },
    { title: "Customer", text: "The business charges the customer AED 200,000 plus AED 10,000 VAT. That AED 10,000 is output VAT." },
    { title: "FTA", text: "Net VAT to pay is AED 10,000 minus AED 5,000, so AED 5,000. The 5% rate is the standard rate on the fact card." },
  ];
  return (
    <Shell title="Where the VAT moves" caption="A classroom chain. Standard rate 5%. Nothing here is filed.">
      <div className="grid gap-2 sm:grid-cols-3">
        {steps.map((item, index) => (
          <button key={item.title} type="button" className={`rounded-2xl border p-3 text-left ${index <= step ? "border-[#6e1d2b] bg-bg" : "border-line"}`} onClick={() => setStep(index)}>
            <p className="text-xs text-gold">{index + 1}</p>
            <p className="font-medium">{item.title}</p>
          </button>
        ))}
      </div>
      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-3 rounded-full bg-[#6e1d2b] transition-all motion-reduce:transition-none" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <p className="mt-3 leading-7" aria-live="polite">{steps[step].text}</p>
    </Shell>
  );
}

export function CtSlider() {
  const [profit, setProfit] = useState(500000);
  const [sbr, setSbr] = useState(false);
  const zero = Math.min(profit, RATES.ctZeroBandAed);
  const taxable = Math.max(0, profit - RATES.ctZeroBandAed);
  const sbrOk = sbr && profit <= RATES.sbrRevenueCapAed;
  const tax = sbrOk ? 0 : Math.round(taxable * RATES.ctHeadlineRate);
  return (
    <Shell title="The two corporate tax bands" caption="0% up to AED 375,000 and 9% above. Small Business Relief is nil only if the conditions hold, including revenue up to AED 3 million, for periods ending on or before 31 December 2029.">
      <label className="block text-sm">Taxable profit, classroom AED {profit.toLocaleString("en-US")}
        <input className="mt-2 w-full" type="range" min={0} max={1000000} step={5000} value={profit} onChange={(event) => setProfit(Number(event.target.value))} />
      </label>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={sbr} onChange={(event) => setSbr(event.target.checked)} />
        Elect Small Business Relief, if the conditions hold
      </label>
      <div className="mt-4 space-y-2">
        <Bar label="0% band" width={zero / 1000000} />
        <Bar label="9% band" width={taxable / 1000000} />
      </div>
      <p className="mt-3 leading-7" aria-live="polite">
        {sbr && profit > RATES.sbrRevenueCapAed
          ? "This profit is above the AED 3 million revenue cap on the fact card, so the election is not the story this slider is telling."
          : sbrOk
            ? "If the relief applies, the estimate here is nil. Registration and filing still apply. This is not an EmaraTax computation."
            : `Estimate: AED ${tax.toLocaleString("en-US")}. That is 9% of the amount above AED 375,000.`}
      </p>
    </Shell>
  );
}

function Bar({ label, width }: { label: string; width: number }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <div className="h-3 rounded-full bg-line">
        <div className="h-3 rounded-full bg-[#8d6b32] motion-reduce:transition-none" style={{ width: `${Math.max(2, width * 100)}%` }} />
      </div>
    </div>
  );
}

export function JournalBoard() {
  const [debit, setDebit] = useState("");
  const [credit, setCredit] = useState("");
  const ok = debit === "rent" && credit === "bank";
  return (
    <Shell title="Post the rent" caption="AED 10,000 leaves the bank account for rent. Use the buttons. A debit increases the expense. A credit decreases the bank account.">
      <div className="grid gap-3 sm:grid-cols-2">
        <TAccount title="Rent expense" debit={debit === "rent" ? "10,000" : ""} credit="" />
        <TAccount title="Bank account" debit="" credit={credit === "bank" ? "10,000" : ""} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setDebit("rent")}>Debit rent</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setCredit("bank")}>Credit bank account</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => { setDebit("bank"); setCredit("rent"); }}>The wrong way round</button>
      </div>
      <p className="mt-3 text-sm" aria-live="polite">{ok ? "That holds. The expense rose and the bank account fell." : debit || credit ? "Not yet. Rent takes the debit. The bank account takes the credit." : "Nothing is posted yet."}</p>
    </Shell>
  );
}

function TAccount({ title, debit, credit }: { title: string; debit: string; credit: string }) {
  return (
    <div className="rounded-2xl border border-line">
      <p className="border-b border-line px-3 py-2 text-sm font-medium">{title}</p>
      <div className="grid grid-cols-2 text-sm">
        <p className="border-r border-line px-3 py-3">Dr {debit}</p>
        <p className="px-3 py-3">Cr {credit}</p>
      </div>
    </div>
  );
}

export function BalanceScale() {
  const [capital, setCapital] = useState(false);
  const [equipment, setEquipment] = useState(false);
  const [loan, setLoan] = useState(false);
  let bank = 0;
  let equip = 0;
  let debt = 0;
  let equity = 0;
  if (capital) { bank += 100000; equity += 100000; }
  if (equipment) { bank -= 40000; equip += 40000; }
  if (loan) { bank += 25000; debt += 25000; }
  const assets = bank + equip;
  const claims = debt + equity;
  return (
    <Shell title="The equation, as you post" caption="Classroom amounts. Assets should keep matching liabilities plus equity.">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setCapital(true)}>Owner pays in AED 100,000</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setEquipment(true)}>Buy equipment for AED 40,000 cash</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setLoan(true)}>Borrow AED 25,000</button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Meter label={`Assets AED ${assets.toLocaleString("en-US")}`} value={assets} />
        <Meter label={`Liabilities + equity AED ${claims.toLocaleString("en-US")}`} value={claims} />
      </div>
      <p className="mt-3 text-sm" aria-live="polite">{assets === claims ? "The two sides match." : "They do not match. Find the missing entry."} Bank AED {bank.toLocaleString("en-US")}, equipment AED {equip.toLocaleString("en-US")}, loan AED {debt.toLocaleString("en-US")}, capital AED {equity.toLocaleString("en-US")}.</p>
    </Shell>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-1 h-3 rounded-full bg-line">
        <div className="h-3 rounded-full bg-[#6e1d2b]" style={{ width: `${Math.min(100, value / 1250)}%` }} />
      </div>
    </div>
  );
}

export function CashTimeline() {
  const [companyId, setCompanyId] = useState(COMPANIES[0]?.id ?? "");
  const points = useMemo(() => cashPath(companyId), [companyId]);
  const min = Math.min(0, ...points.map((point) => point.balanceAed));
  const max = Math.max(1, ...points.map((point) => point.balanceAed));
  return (
    <Shell title="Cash through a teaching year" caption="The correct path for a simulator company. The height is the bank balance after each step.">
      <label className="text-sm">Company
        <select className="mt-1 block w-full rounded-xl border border-line bg-bg px-3 py-2" value={companyId} onChange={(event) => setCompanyId(event.target.value)}>
          {COMPANIES.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </select>
      </label>
      <div className="mt-4 flex h-36 items-end gap-1" aria-hidden="true">
        {points.map((point) => (
          <div key={point.date + point.title} className="flex-1 rounded-t bg-[#8d6b32]" title={`${point.date} ${point.title}`} style={{ height: `${Math.max(8, ((point.balanceAed - min) / (max - min)) * 100)}%` }} />
        ))}
      </div>
      <ol className="mt-3 max-h-40 space-y-1 overflow-auto text-sm">
        {points.map((point) => <li key={point.date + point.title}>{point.date} · {point.title} · AED {point.balanceAed.toLocaleString("en-US")}</li>)}
      </ol>
    </Shell>
  );
}

export function GroupSim() {
  const [fee, setFee] = useState(false);
  const [dropFee, setDropFee] = useState(false);
  const [dropInvestment, setDropInvestment] = useState(false);
  const holdingProfit = fee ? -20000 : 0;
  const tradingProfit = fee ? 20000 : 0;
  const groupProfit = dropFee || !fee ? 0 : holdingProfit + tradingProfit;
  const holdingCash = 30000;
  const tradingCash = 50000;
  const groupCash = holdingCash + tradingCash;
  const investment = dropInvestment ? 0 : 50000;
  return (
    <Shell title="Two companies, then the group" caption="Classroom dirhams, not a tax threshold. Holding cash AED 30,000. Trading cash AED 50,000. Holding's investment in Trading is AED 50,000.">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setFee(true)}>Trading bills Holding AED 20,000</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setDropFee(true)}>Eliminate the fee</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setDropInvestment(true)}>Eliminate the investment</button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3 text-sm">
        <Figure label="Holding profit" value={holdingProfit} />
        <Figure label="Trading profit" value={tradingProfit} />
        <Figure label="Group profit" value={groupProfit} />
        <Figure label="Group cash" value={groupCash} />
        <Figure label="Investment still in the group" value={investment} />
      </div>
      <p className="mt-3 leading-7" aria-live="polite">
        {dropFee && fee ? "The fee has left the group total. Each company's books still show it." : fee ? "Both profits moved. The group did not earn AED 20,000 from outside." : "No internal invoice yet."}
        {dropInvestment ? " The investment and Trading's capital cancel, so the group is not showing that it owns itself." : ""}
      </p>
    </Shell>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-line p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-display text-2xl">AED {value.toLocaleString("en-US")}</p>
    </div>
  );
}

export function FxBoard() {
  const [rate, setRate] = useState(4.1);
  const [paid, setPaid] = useState(false);
  const invoice = 40000;
  const now = Math.round(10000 * rate);
  const difference = now - invoice;
  return (
    <Shell title="A euro fee, revalued" caption="EUR 10,000 at a classroom rate of AED 4.00 is AED 40,000. That 4.00 is not an official fixing. The dollar peg is on the fact card, and this invoice is in euros.">
      <label className="block text-sm">Closing or receipt rate, AED {rate.toFixed(2)} per euro
        <input className="mt-2 w-full" type="range" min={3.6} max={4.4} step={0.05} value={rate} onChange={(event) => setRate(Number(event.target.value))} />
      </label>
      <button type="button" className="mt-3 rounded-full border border-line px-3 py-1 text-sm" onClick={() => setPaid((value) => !value)}>{paid ? "Mark unpaid again" : "Customer pays at this rate"}</button>
      <p className="mt-3 leading-7" aria-live="polite">
        The dirham amount is now AED {now.toLocaleString("en-US")}. The difference of AED {difference.toLocaleString("en-US")} is {paid ? "realised, because the cash moved." : "unrealised, because the invoice is still open."}
      </p>
    </Shell>
  );
}

const BY_LESSON: Record<string, () => ReactNode> = {
  "m06-what-vat-is": () => <VatFlow />,
  "m06-calculate-and-record": () => <VatFlow />,
  "m08-what-ct-is": () => <CtSlider />,
  "m03-debits-credits": () => <JournalBoard />,
  "m01-equation": () => <BalanceScale />,
  "m05-balance-sheet": () => <BalanceScale />,
  "m05-cash-flow": () => <CashTimeline />,
  "m13-separate-books": () => <GroupSim />,
  "m13-foreign-currency": () => <FxBoard />,
};

export function LessonSimulation({ lessonId }: { lessonId: string }) {
  const render = BY_LESSON[lessonId];
  if (!render) return null;
  return render();
}
