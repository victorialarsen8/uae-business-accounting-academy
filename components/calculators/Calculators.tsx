"use client";

import { useMemo, useState } from "react";
import { Guide } from "@/components/guide/Guide";
import {
  breakEven,
  budgetVariance,
  decliningBalanceDepreciation,
  estimateCorporateTax,
  estimateGratuity,
  estimatePayroll,
  fifoCost,
  financialRatios,
  landedCost,
  markupOnCost,
  netProfit,
  profitMargin,
  roi,
  straightLineDepreciation,
  vatOnExclusive,
  vatOnInclusive,
  vatPosition,
  vatRegistrationPosition,
  weightedAverageCost,
  workingCapital,
  type CorporateTaxInput,
} from "@/lib/calculators";
import { cashForecast } from "@/lib/calculators";
import { balanceSheet, profitAndLoss, type JournalEntry } from "@/lib/ledger/engine";
import { CHART } from "@/lib/ledger/accounts";
import { RATES, aedToFils, formatAed, formatPercent } from "@/lib/money";

const TOOLS = [
  ["vat", "VAT"],
  ["inclusive", "Inclusive price"],
  ["position", "VAT payable"],
  ["threshold", "Registration tracker"],
  ["ct", "Corporate tax"],
  ["profit", "Profit and margin"],
  ["breakeven", "Break-even"],
  ["depreciation", "Depreciation"],
  ["cash", "Cash forecast"],
  ["landed", "Landed cost"],
  ["roi", "ROI"],
  ["gratuity", "Gratuity"],
  ["payroll", "Salary"],
  ["capital", "Working capital"],
  ["ratios", "Ratios"],
  ["budget", "Budget"],
  ["stock", "FIFO and average"],
  ["statements", "Statement lab"],
] as const;

export function Calculators() {
  const [tool, setTool] = useState<(typeof TOOLS)[number][0]>("vat");
  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Dirhams, fils, and the sourced rates</p>
      <h1 className="font-display mt-2 text-5xl">Financial calculators</h1>
      <Guide pose="calculate" say="Change a figure and watch the result." className="mt-4" />
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Standard VAT is {formatPercent(RATES.vatStandardRate)}. Corporate tax is {formatPercent(RATES.ctHeadlineRate)} above AED {RATES.ctZeroBandAed.toLocaleString("en-US")}. Each tool shows the formula and what the result means. None of them files a return.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {TOOLS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTool(id)} className={`rounded-full px-3 py-1 text-sm ${tool === id ? "bg-[#6e1d2b] text-[#fbf7f0]" : "border border-line"}`}>{label}</button>
        ))}
      </div>
      <div className="panel mt-6 p-5">
        {tool === "vat" ? <VatTool /> : null}
        {tool === "inclusive" ? <InclusiveTool /> : null}
        {tool === "position" ? <PositionTool /> : null}
        {tool === "threshold" ? <ThresholdTool /> : null}
        {tool === "ct" ? <CorporateTool /> : null}
        {tool === "profit" ? <ProfitTool /> : null}
        {tool === "breakeven" ? <BreakTool /> : null}
        {tool === "depreciation" ? <DepreciationTool /> : null}
        {tool === "cash" ? <CashTool /> : null}
        {tool === "landed" ? <LandedTool /> : null}
        {tool === "roi" ? <RoiTool /> : null}
        {tool === "gratuity" ? <GratuityTool /> : null}
        {tool === "payroll" ? <PayrollTool /> : null}
        {tool === "capital" ? <CapitalTool /> : null}
        {tool === "ratios" ? <RatioTool /> : null}
        {tool === "budget" ? <BudgetTool /> : null}
        {tool === "stock" ? <StockTool /> : null}
        {tool === "statements" ? <StatementLab /> : null}
      </div>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block text-sm">
      {label}
      <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={Number.isFinite(value) ? value : 0} onChange={(event) => onChange(Number(event.target.value))} type="number" />
    </label>
  );
}

function Result({ title, formula, meaning, children }: { title: string; formula: string; meaning: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="text-sm"><span className="text-gold">Formula. </span>{formula}</p>
      {children}
      <p className="text-sm leading-6"><span className="text-gold">What it means. </span>{meaning}</p>
    </div>
  );
}

function VatTool() {
  const [net, setNet] = useState(100000);
  const result = vatOnExclusive(net);
  return (
    <Result title="Add 5% VAT" formula="VAT = net × 0.05, rounded to the nearest fil." meaning="Quote the net, the VAT and the gross. The VAT is not your revenue.">
      <Field label="Net amount (AED)" value={net} onChange={setNet} />
      <p>VAT {formatAed(result.vatFils)} · Customer pays {formatAed(result.grossFils)}</p>
    </Result>
  );
}

function InclusiveTool() {
  const [gross, setGross] = useState(105000);
  const result = vatOnInclusive(gross);
  return (
    <Result title="Price already includes VAT" formula="VAT = gross × 5/105. Net = gross − VAT." meaning="Taking 5% off the gross overstates the tax. Use five one-hundred-and-fifths.">
      <Field label="Gross amount (AED)" value={gross} onChange={setGross} />
      <p>Net {formatAed(result.netFils)} · VAT {formatAed(result.vatFils)}</p>
    </Result>
  );
}

function PositionTool() {
  const [output, setOutput] = useState(15000);
  const [input, setInput] = useState(4000);
  const result = vatPosition(output, input);
  return (
    <Result title="VAT to pay or recover" formula="Payable = output VAT − recoverable input VAT." meaning={result.refundPosition ? "You are in a refund position. That is a claim, not cash, until the FTA pays." : "This is the net you would expect on the return if the ledgers agree."}>
      <Field label="Output VAT (AED)" value={output} onChange={setOutput} />
      <Field label="Recoverable input VAT (AED)" value={input} onChange={setInput} />
      <p>{result.refundPosition ? "Refund position" : "Payable"} {formatAed(Math.abs(result.payableFils))}</p>
    </Result>
  );
}

function ThresholdTool() {
  const [amounts, setAmounts] = useState("30000,40000,25000,50000,20000,35000,28000,42000,31000,27000,36000,45000");
  const months = amounts.split(",").map((part) => Number(part.trim()) || 0);
  const total = months.reduce((sum, month) => sum + month, 0);
  const status = vatRegistrationPosition(total);
  const words = status.status === "mandatory" ? "Mandatory registration if these are taxable supplies and imports." : status.status === "voluntary-band" ? "You may register. You are not over the mandatory line." : "Below the voluntary threshold on these figures.";
  return (
    <Result title="Rolling registration tracker" formula="Add twelve months of taxable supplies and imports. Leave capital-asset sales out. Compare with AED 375,000 and AED 187,500." meaning={words}>
      <label className="block text-sm">Twelve monthly amounts, comma separated
        <textarea className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={amounts} onChange={(event) => setAmounts(event.target.value)} />
      </label>
      <p>Total {formatAed(status.totalFils)}. Distance to the mandatory line: {formatAed(status.headroomToMandatoryFils)}.</p>
    </Result>
  );
}

function CorporateTool() {
  const [input, setInput] = useState<CorporateTaxInput>({
    taxableIncomeAed: 500000,
    revenueAed: 1800000,
    periodEnd: "2026-12-31",
    electSmallBusinessRelief: false,
    residentTaxablePerson: true,
    priorPeriodsWithinCap: true,
    memberOfLargeMneGroup: false,
    qualifyingFreeZonePerson: false,
    qualifyingIncomeAed: 0,
    nonQualifyingRevenueAed: 0,
    totalRevenueForDeMinimisAed: 1800000,
    deMinimisFailed: false,
  });
  const result = estimateCorporateTax(input);
  const set = (patch: Partial<CorporateTaxInput>) => setInput((current) => ({ ...current, ...patch }));
  return (
    <Result title="Corporate tax estimate" formula="Ordinary: 9% × taxable income above AED 375,000. Small Business Relief: nil, if the conditions hold. Qualifying free zone: 9% × non-qualifying taxable income, with no zero band." meaning="This is not an EmaraTax computation and it does not apply the interest cap or a multinational top-up.">
      <Field label="Taxable income (AED)" value={input.taxableIncomeAed} onChange={(value) => set({ taxableIncomeAed: value })} />
      <Field label="Revenue (AED)" value={input.revenueAed} onChange={(value) => set({ revenueAed: value, totalRevenueForDeMinimisAed: value })} />
      <label className="block text-sm">Period end
        <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" type="date" value={input.periodEnd} onChange={(event) => set({ periodEnd: event.target.value })} />
      </label>
      <Check label="Elect Small Business Relief" checked={input.electSmallBusinessRelief} onChange={(value) => set({ electSmallBusinessRelief: value })} />
      <Check label="Resident taxable person" checked={input.residentTaxablePerson} onChange={(value) => set({ residentTaxablePerson: value })} />
      <Check label="Every earlier period was also within AED 3 million" checked={input.priorPeriodsWithinCap} onChange={(value) => set({ priorPeriodsWithinCap: value })} />
      <Check label="Member of an excluded multinational group" checked={input.memberOfLargeMneGroup} onChange={(value) => set({ memberOfLargeMneGroup: value })} />
      <Check label="Treat as a Qualifying Free Zone Person" checked={input.qualifyingFreeZonePerson} onChange={(value) => set({ qualifyingFreeZonePerson: value })} />
      {input.qualifyingFreeZonePerson ? (
        <>
          <Field label="Qualifying income inside taxable income (AED)" value={input.qualifyingIncomeAed} onChange={(value) => set({ qualifyingIncomeAed: value })} />
          <Field label="Non-qualifying revenue (AED)" value={input.nonQualifyingRevenueAed} onChange={(value) => set({ nonQualifyingRevenueAed: value })} />
        </>
      ) : null}
      <p className="text-lg">Estimated tax {formatAed(result.taxFils)}</p>
      <ul className="list-disc pl-5 text-sm leading-6">{result.notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </Result>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function ProfitTool() {
  const [revenue, setRevenue] = useState(200000);
  const [cogs, setCogs] = useState(80000);
  const [opex, setOpex] = useState(70000);
  const net = netProfit(revenue, cogs, opex);
  const margin = profitMargin(net, revenue);
  const markup = markupOnCost(aedToFils(revenue) - aedToFils(cogs), cogs);
  const gross = aedToFils(revenue) - aedToFils(cogs);
  return (
    <Result title="Gross profit, net profit, margin and markup" formula="Gross = revenue − cost of goods. Net = gross − operating costs. Margin = net ÷ revenue. Markup = gross profit ÷ cost." meaning="A 25% markup on cost is a 20% margin on price. Say which one the quote uses.">
      <Field label="Revenue (AED)" value={revenue} onChange={setRevenue} />
      <Field label="Cost of goods (AED)" value={cogs} onChange={setCogs} />
      <Field label="Operating costs (AED)" value={opex} onChange={setOpex} />
      <p>Gross {formatAed(gross)} · Net {formatAed(net)} · Net margin {margin === null ? "—" : formatPercent(margin)} · Markup on cost {markup === null ? "—" : formatPercent(markup)}</p>
    </Result>
  );
}

function BreakTool() {
  const [fixed, setFixed] = useState(14000);
  const [price, setPrice] = useState(500);
  const [variable, setVariable] = useState(150);
  const result = breakEven(fixed, price, variable);
  return (
    <Result title="Break-even" formula="Units = fixed costs ÷ (price − variable cost)." meaning={result.note}>
      <Field label="Fixed costs (AED)" value={fixed} onChange={setFixed} />
      <Field label="Price (AED)" value={price} onChange={setPrice} />
      <Field label="Variable cost (AED)" value={variable} onChange={setVariable} />
      <p>{result.units === null ? "No break-even." : `${result.units.toFixed(2)} units, about ${formatAed(result.salesFils ?? 0)} of sales.`}</p>
    </Result>
  );
}

function DepreciationTool() {
  const [cost, setCost] = useState(48000);
  const [years, setYears] = useState(4);
  const [residual, setResidual] = useState(0);
  const [rate, setRate] = useState(0.25);
  const straight = straightLineDepreciation(cost, residual, Math.max(1, years));
  const declining = decliningBalanceDepreciation(cost, rate, Math.max(1, years), residual);
  return (
    <Result title="Depreciation" formula="Straight line: (cost − residual) ÷ life. Declining balance: book value × rate, not below residual." meaning="Depreciation is not cash and it is not a market value. It spreads the cost.">
      <Field label="Cost (AED)" value={cost} onChange={setCost} />
      <Field label="Residual (AED)" value={residual} onChange={setResidual} />
      <Field label="Years" value={years} onChange={setYears} />
      <Field label="Declining rate (0.25 = 25%)" value={rate} onChange={setRate} />
      <p>Year 1 straight line {formatAed(straight[0]?.chargeFils ?? 0)}. Year 1 declining {formatAed(declining[0]?.chargeFils ?? 0)}.</p>
    </Result>
  );
}

function CashTool() {
  const [opening, setOpening] = useState(80000);
  const [receipts, setReceipts] = useState(20000);
  const [payments, setPayments] = useState(70000);
  const months = [0, 1, 2].map((index) => ({ label: `Month ${index + 1}`, inflowAed: receipts, outflowAed: payments }));
  const forecast = cashForecast(opening, months);
  return (
    <Result title="Three-month cash forecast" formula="Closing = opening + receipts − payments, rolled forward." meaning="A negative closing balance is a funding problem, even if the year is profitable.">
      <Field label="Opening cash (AED)" value={opening} onChange={setOpening} />
      <Field label="Monthly receipts (AED)" value={receipts} onChange={setReceipts} />
      <Field label="Monthly payments (AED)" value={payments} onChange={setPayments} />
      <ul>{forecast.map((month) => <li key={month.label}>{month.label}: {formatAed(month.closingFils)}</li>)}</ul>
    </Result>
  );
}

function LandedTool() {
  const [cif, setCif] = useState(100000);
  const [duty, setDuty] = useState(RATES.customsCommonRate);
  const [freight, setFreight] = useState(0);
  const [recover, setRecover] = useState(true);
  const result = landedCost({ cifAed: cif, dutyRate: duty, extraFreightAed: freight, extraInsuranceAed: 0, otherAed: 0, vatRecoverable: recover });
  return (
    <Result title="Landed cost" formula="Duty = CIF × duty rate. Import VAT = 5% × (CIF + duty). Inventory excludes VAT only when it is recoverable." meaning={result.note}>
      <Field label="CIF (AED)" value={cif} onChange={setCif} />
      <label className="block text-sm">Duty rate
        <select className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={duty} onChange={(event) => setDuty(Number(event.target.value))}>
          <option value={0.05}>Common 5%</option>
          <option value={0}>Exempt 0%</option>
          <option value={0.5}>Alcohol 50%</option>
          <option value={1}>Tobacco 100%</option>
        </select>
      </label>
      <Field label="Freight not already in CIF (AED)" value={freight} onChange={setFreight} />
      <Check label="Import VAT is recoverable" checked={recover} onChange={setRecover} />
      <p>Duty {formatAed(result.dutyFils)} · Import VAT {formatAed(result.importVatFils)} · Inventory {formatAed(result.inventoryCostFils)} · Cash out {formatAed(result.cashOutFils)}</p>
    </Result>
  );
}

function RoiTool() {
  const [gain, setGain] = useState(25000);
  const [invested, setInvested] = useState(100000);
  const result = roi(gain, invested);
  return (
    <Result title="Return on investment" formula="ROI = gain ÷ amount invested." meaning="A simple ratio. It is not a business valuation and it ignores time.">
      <Field label="Gain (AED)" value={gain} onChange={setGain} />
      <Field label="Invested (AED)" value={invested} onChange={setInvested} />
      <p>{result === null ? "Enter an investment above zero." : formatPercent(result)}</p>
    </Result>
  );
}

function GratuityTool() {
  const [basic, setBasic] = useState(9000);
  const [days, setDays] = useState(365);
  const [unpaid, setUnpaid] = useState(0);
  const [nationality, setNationality] = useState<"foreign" | "uae">("foreign");
  const result = estimateGratuity({ basicMonthlyAed: basic, serviceDays: days, unpaidDays: unpaid, nationality, fullTime: true });
  return (
    <Result title="End-of-service gratuity" formula="Daily basic = monthly basic ÷ 30. Then 21 days a year for the first five years and 30 days after, once one year is complete. Cap: 24 months of basic wage." meaning={result.message}>
      <Field label="Basic wage per month (AED)" value={basic} onChange={setBasic} />
      <Field label="Calendar days of service" value={days} onChange={setDays} />
      <Field label="Unpaid absence days" value={unpaid} onChange={setUnpaid} />
      <label className="block text-sm">Worker
        <select className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={nationality} onChange={(event) => setNationality(event.target.value as "foreign" | "uae")}>
          <option value="foreign">Foreign full-time</option>
          <option value="uae">UAE national</option>
        </select>
      </label>
      <p>{result.applies ? formatAed(result.gratuityFils) : "Formula not used."} {result.capped ? "Cap applied." : ""}</p>
    </Result>
  );
}

function PayrollTool() {
  const [basic, setBasic] = useState(8000);
  const [allowances, setAllowances] = useState(4000);
  const [emirati, setEmirati] = useState(false);
  const result = estimatePayroll({ basicAed: basic, allowancesAed: allowances, emiratiPrivateSectorLaw57: emirati, pensionableAed: basic, yearsOfServiceForGratuityRate: 1 });
  return (
    <Result title="Salary cost" formula={emirati ? "Law 57: employee 11%, employer 15%, with 2.5% government support below AED 20,000 pensionable salary." : "Gross pay, plus a monthly gratuity accrual of basic ÷ 30 × 21 ÷ 12 during the first five years."} meaning="No personal income tax is deducted. WPS is how the wage is paid, not a second cost.">
      <Field label="Basic (AED)" value={basic} onChange={setBasic} />
      <Field label="Allowances (AED)" value={allowances} onChange={setAllowances} />
      <Check label="Emirati, private sector, first insured on or after 31 Oct 2023" checked={emirati} onChange={setEmirati} />
      <p>Net pay {formatAed(result.netPayFils)} · Employer cost {formatAed(result.employerCostFils)}</p>
      <ul className="list-disc pl-5 text-sm">{result.notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </Result>
  );
}

function CapitalTool() {
  const [cash, setCash] = useState(40000);
  const [receivables, setReceivables] = useState(20000);
  const [inventory, setInventory] = useState(10000);
  const [liabilities, setLiabilities] = useState(30000);
  const result = workingCapital({ cashAed: cash, receivablesAed: receivables, inventoryAed: inventory, otherCurrentAssetsAed: 0, currentLiabilitiesAed: liabilities });
  return (
    <Result title="Working capital" formula="Working capital = current assets − current liabilities. Current ratio = current assets ÷ current liabilities. Quick ratio excludes inventory." meaning="A thin quick ratio means you are relying on selling stock, or on customers paying, before you can pay bills.">
      <Field label="Cash" value={cash} onChange={setCash} />
      <Field label="Receivables" value={receivables} onChange={setReceivables} />
      <Field label="Inventory" value={inventory} onChange={setInventory} />
      <Field label="Current liabilities" value={liabilities} onChange={setLiabilities} />
      <p>{formatAed(result.workingCapitalFils)} · current {result.currentRatio?.toFixed(2) ?? "—"} · quick {result.quickRatio?.toFixed(2) ?? "—"}</p>
    </Result>
  );
}

function RatioTool() {
  const [revenue, setRevenue] = useState(200000);
  const [cogs, setCogs] = useState(80000);
  const [profit, setProfit] = useState(40000);
  const [assets, setAssets] = useState(70000);
  const [inventory, setInventory] = useState(10000);
  const [current, setCurrent] = useState(30000);
  const [debt, setDebt] = useState(50000);
  const [equity, setEquity] = useState(100000);
  const ratios = financialRatios({ revenueAed: revenue, cogsAed: cogs, netProfitAed: profit, currentAssetsAed: assets, inventoryAed: inventory, currentLiabilitiesAed: current, totalLiabilitiesAed: debt, equityAed: equity });
  return (
    <Result title="Financial ratios" formula="Gross margin = (revenue − cost) ÷ revenue. Net margin = profit ÷ revenue. Debt to equity = liabilities ÷ equity." meaning="Compare with your own last quarter before you compare with a different industry.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Revenue" value={revenue} onChange={setRevenue} />
        <Field label="Cost of goods" value={cogs} onChange={setCogs} />
        <Field label="Net profit" value={profit} onChange={setProfit} />
        <Field label="Current assets" value={assets} onChange={setAssets} />
        <Field label="Inventory" value={inventory} onChange={setInventory} />
        <Field label="Current liabilities" value={current} onChange={setCurrent} />
        <Field label="Total liabilities" value={debt} onChange={setDebt} />
        <Field label="Equity" value={equity} onChange={setEquity} />
      </div>
      <p>Gross {ratios.grossMargin === null ? "—" : formatPercent(ratios.grossMargin)} · Net {ratios.netMargin === null ? "—" : formatPercent(ratios.netMargin)} · Current {ratios.currentRatio?.toFixed(2) ?? "—"} · Quick {ratios.quickRatio?.toFixed(2) ?? "—"} · Debt/equity {ratios.debtToEquity?.toFixed(2) ?? "—"}</p>
    </Result>
  );
}

function BudgetTool() {
  const [salesBudget, setSalesBudget] = useState(100000);
  const [salesActual, setSalesActual] = useState(90000);
  const [rentBudget, setRentBudget] = useState(20000);
  const [rentActual, setRentActual] = useState(20000);
  const result = budgetVariance([
    { name: "Sales", budgetAed: salesBudget, actualAed: salesActual, kind: "income" },
    { name: "Rent", budgetAed: rentBudget, actualAed: rentActual, kind: "expense" },
  ]);
  return (
    <Result title="Budget against actual" formula="Variance = actual − budget. For income, positive is better. For cost, positive means you spent more." meaning="Name the cause: volume, price, or a cost you did not plan.">
      <Field label="Sales budget" value={salesBudget} onChange={setSalesBudget} />
      <Field label="Sales actual" value={salesActual} onChange={setSalesActual} />
      <Field label="Rent budget" value={rentBudget} onChange={setRentBudget} />
      <Field label="Rent actual" value={rentActual} onChange={setRentActual} />
      <ul>{result.lines.map((line) => <li key={line.name}>{line.name}: variance {formatAed(line.varianceFils)}</li>)}</ul>
    </Result>
  );
}

function StockTool() {
  const fifo = fifoCost([{ units: 10, unitCostAed: 50 }, { units: 10, unitCostAed: 80 }], 12);
  const average = weightedAverageCost([{ units: 10, unitCostAed: 50 }, { units: 10, unitCostAed: 80 }]);
  return (
    <Result title="FIFO and weighted average" formula="FIFO costs the oldest units first. Weighted average = total cost ÷ total units." meaning="Use one method and keep it. The example is 10 units at AED 50 and 10 at AED 80, selling 12.">
      <p>FIFO cost of 12 units {fifo ? formatAed(fifo.cogsFils) : "—"}. Average unit cost {average ? formatAed(average.averageFils) : "—"}.</p>
    </Result>
  );
}

function StatementLab() {
  const [revenue, setRevenue] = useState(100000);
  const [cogs, setCogs] = useState(40000);
  const [opex, setOpex] = useState(25000);
  const [cash, setCash] = useState(80000);
  const [receivable, setReceivable] = useState(20000);
  const [equipment, setEquipment] = useState(30000);
  const [payable, setPayable] = useState(15000);
  const [capital, setCapital] = useState(80000);
  const profit = revenue - cogs - opex;
  const assets = cash + receivable + equipment;
  const financed = payable + capital + profit;
  const gap = Math.round((financed - assets) * 100) / 100;
  const entries = useMemo(() => (gap === 0 ? buildLabEntries({ revenue, cogs, opex, cash, receivable, equipment, payable, capital }) : null), [revenue, cogs, opex, cash, receivable, equipment, payable, capital, gap]);
  const sheet = entries ? balanceSheet(entries, CHART) : null;
  const pnl = entries ? profitAndLoss(entries, CHART) : null;
  return (
    <Result title="Statements that recalculate" formula="Assets = liabilities + capital + profit. Profit = revenue − costs." meaning="If you raise revenue and do not raise cash or receivables, the sheet stops balancing. That is the lesson.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Revenue" value={revenue} onChange={setRevenue} />
        <Field label="Cost of goods" value={cogs} onChange={setCogs} />
        <Field label="Operating costs" value={opex} onChange={setOpex} />
        <Field label="Cash" value={cash} onChange={setCash} />
        <Field label="Receivables" value={receivable} onChange={setReceivable} />
        <Field label="Equipment" value={equipment} onChange={setEquipment} />
        <Field label="Payables" value={payable} onChange={setPayable} />
        <Field label="Share capital" value={capital} onChange={setCapital} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setCash((value) => value + gap)}>Put the gap into cash</button>
        <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={() => setReceivable((value) => value + gap)}>Put the gap into receivables</button>
      </div>
      <p>Profit from the figures {formatAed(aedToFils(profit))}. Assets {formatAed(aedToFils(assets))}. Liabilities plus equity {formatAed(aedToFils(financed))}.</p>
      {sheet && pnl ? (
        <p className="text-good">The ledger agrees: profit {formatAed(pnl.netIncomeFils)}, and the balance sheet {sheet.balanced ? "ties" : "does not tie"}.</p>
      ) : (
        <p className="text-bad">Out by AED {gap.toLocaleString("en-US")}. Profit moved without a matching asset or liability. Use one of the buttons, or edit a figure yourself.</p>
      )}
    </Result>
  );
}

function buildLabEntries(input: { revenue: number; cogs: number; opex: number; cash: number; receivable: number; equipment: number; payable: number; capital: number }): JournalEntry[] | null {
  const lines = [
    { accountId: "1000", debitFils: aedToFils(input.cash), creditFils: 0 },
    { accountId: "1100", debitFils: aedToFils(input.receivable), creditFils: 0 },
    { accountId: "1500", debitFils: aedToFils(input.equipment), creditFils: 0 },
    { accountId: "2000", debitFils: 0, creditFils: aedToFils(input.payable) },
    { accountId: "3000", debitFils: 0, creditFils: aedToFils(input.capital) },
    { accountId: "4000", debitFils: 0, creditFils: aedToFils(input.revenue) },
    { accountId: "5000", debitFils: aedToFils(input.cogs), creditFils: 0 },
    { accountId: "6000", debitFils: aedToFils(input.opex), creditFils: 0 },
  ].filter((line) => line.debitFils > 0 || line.creditFils > 0);
  const debit = lines.reduce((sum, line) => sum + line.debitFils, 0);
  const credit = lines.reduce((sum, line) => sum + line.creditFils, 0);
  if (debit !== credit || lines.length < 2) return null;
  return [{ id: "lab", date: "2026-12-31", memo: "Statement lab", lines }];
}
