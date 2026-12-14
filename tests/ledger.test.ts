import { describe, expect, it } from "vitest";
import { CHART } from "@/lib/ledger/accounts";
import {
  LedgerError,
  assertBalanced,
  balanceSheet,
  cashFlow,
  profitAndLoss,
  reversal,
  trialBalance,
  type JournalEntry,
} from "@/lib/ledger/engine";
import { aedToFils } from "@/lib/money";
import { COMPANIES, buildYear, choiceToEntry, correctEntries } from "@/lib/simulator/year";
import { estimateGratuity, straightLineDepreciation } from "@/lib/calculators";

function entry(partial: Omit<JournalEntry, "lines"> & { lines: JournalEntry["lines"] }): JournalEntry {
  return partial;
}

describe("double-entry ledger", () => {
  it("rejects an unbalanced entry", () => {
    const bad = entry({
      id: "bad",
      date: "2026-01-01",
      memo: "One sided",
      lines: [{ accountId: "1000", debitFils: 10000, creditFils: 0 }],
    });
    expect(() => assertBalanced(bad, CHART)).toThrow(LedgerError);
    try {
      assertBalanced(bad, CHART);
    } catch (error) {
      expect(error).toBeInstanceOf(LedgerError);
      expect((error as LedgerError).code).toBe("unbalanced");
    }
  });

  it("rejects a line that is both a debit and a credit", () => {
    const bad = entry({
      id: "both",
      date: "2026-01-01",
      memo: "Both sides",
      lines: [
        { accountId: "1000", debitFils: 100, creditFils: 100 },
        { accountId: "3000", debitFils: 0, creditFils: 100 },
      ],
    });
    expect(() => assertBalanced(bad, CHART)).toThrow(LedgerError);
  });

  it("keeps a simple capital entry in balance across the statements", () => {
    const entries = [
      entry({
        id: "cap",
        date: "2026-01-01",
        memo: "Capital",
        lines: [
          { accountId: "1000", debitFils: 50000000, creditFils: 0 },
          { accountId: "3000", debitFils: 0, creditFils: 50000000 },
        ],
      }),
    ];
    const trial = trialBalance(entries, CHART);
    expect(trial.balanced).toBe(true);
    expect(trial.totalDebitFils).toBe(trial.totalCreditFils);
    const sheet = balanceSheet(entries, CHART);
    expect(sheet.balanced).toBe(true);
    expect(sheet.imbalanceFils).toBe(0);
    expect(sheet.totalAssetsFils).toBe(50000000);
    expect(profitAndLoss(entries, CHART).netIncomeFils).toBe(0);
    const flow = cashFlow(entries, CHART);
    expect(flow.tiesToCash).toBe(true);
    expect(flow.buckets.financing).toBe(50000000);
  });

  it("shows that profit and cash are different when revenue is still receivable", () => {
    const entries = [
      entry({
        id: "sale",
        date: "2026-02-01",
        memo: "Invoice",
        lines: [
          { accountId: "1100", debitFils: 105000, creditFils: 0 },
          { accountId: "4000", debitFils: 0, creditFils: 100000 },
          { accountId: "2100", debitFils: 0, creditFils: 5000 },
        ],
      }),
    ];
    expect(profitAndLoss(entries, CHART).netIncomeFils).toBe(100000);
    expect(cashFlow(entries, CHART).netFils).toBe(0);
    expect(balanceSheet(entries, CHART).balanced).toBe(true);
  });

  it("reverses an entry by swapping sides", () => {
    const original = entry({
      id: "orig",
      date: "2026-03-01",
      memo: "Rent",
      lines: [
        { accountId: "6000", debitFils: 1000, creditFils: 0 },
        { accountId: "1000", debitFils: 0, creditFils: 1000 },
      ],
    });
    const reversed = reversal(original, "rev", "Reverse rent");
    const trial = trialBalance([original, reversed], CHART);
    expect(trial.rows).toHaveLength(0);
    expect(trial.balanced).toBe(true);
  });
});

describe("simulator years", () => {
  it("posts a balanced year for every company and ties the statements", () => {
    expect(COMPANIES).toHaveLength(6);
    for (const company of COMPANIES) {
      const steps = buildYear(company);
      expect(steps.length).toBeGreaterThan(8);
      for (const step of steps) {
        expect(step.mistakes.length).toBeGreaterThan(0);
        expect(() => choiceToEntry(step.correct, step.id, step.date)).not.toThrow();
      }
      const entries = correctEntries(company);
      const trial = trialBalance(entries, CHART);
      expect(trial.balanced, company.id).toBe(true);
      expect(trial.totalDebitFils).toBe(trial.totalCreditFils);

      const sheet = balanceSheet(entries, CHART);
      expect(sheet.balanced, company.id).toBe(true);
      expect(sheet.imbalanceFils).toBe(0);
      expect(sheet.totalAssetsFils).toBe(sheet.totalLiabilitiesFils + sheet.equityIncludingEarningsFils);

      const flow = cashFlow(entries, CHART);
      expect(flow.tiesToCash, company.id).toBe(true);
      expect(flow.closingCashFils).toBe(flow.netFils);

      const depreciation = straightLineDepreciation(company.equipmentAed, 0, company.depreciationYears).reduce(
        (sum, row) => sum + row.chargeFils,
        0,
      );
      const eos = estimateGratuity({
        basicMonthlyAed: company.monthlyBasicAed,
        serviceDays: 365,
        unpaidDays: 0,
        nationality: "foreign",
        fullTime: true,
      }).gratuityFils;
      const expectedProfit =
        aedToFils(company.salesStandardAed + company.salesZeroRatedAed) -
        aedToFils(company.cogsAed) -
        aedToFils(company.formationFeeAed) -
        aedToFils(company.annualRentAed) -
        depreciation -
        aedToFils(company.monthlyGrossSalaryAed * 12) -
        eos -
        aedToFils(company.bankChargesAed) -
        aedToFils(company.serviceCostsAed) -
        aedToFils(company.fxLossAed);
      expect(sheet.netIncomeFils, company.id).toBe(expectedProfit);
      expect(sheet.netIncomeFils).not.toBe(flow.netFils);
    }
  });

  it("clears the VAT control accounts on the correct path", () => {
    for (const company of COMPANIES) {
      const sheet = balanceSheet(correctEntries(company), CHART);
      const vatAccounts = [...sheet.assets, ...sheet.liabilities].filter((line) => line.accountId === "1200" || line.accountId === "2100");
      expect(vatAccounts, company.id).toHaveLength(0);
    }
  });
});
