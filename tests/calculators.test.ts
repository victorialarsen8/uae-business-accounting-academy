import { describe, expect, it } from "vitest";
import {
  breakEven,
  budgetVariance,
  decliningBalanceDepreciation,
  deMinimisSatisfied,
  estimateCorporateTax,
  estimateGratuity,
  estimatePayroll,
  fifoCost,
  financialRatios,
  landedCost,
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
} from "@/lib/calculators";
import { RATES, aedToFils } from "@/lib/money";
import { corporateTaxDueDate, vatDueDate } from "@/lib/compliance/calendar";
import { calculateVatReturn, emptyVatReturn } from "@/lib/vat/return";

describe("verified rate file", () => {
  it("holds the figures checked against official texts on 14 December 2026", () => {
    expect(RATES.vatStandardRate).toBe(0.05);
    expect(RATES.vatMandatoryThresholdAed).toBe(375000);
    expect(RATES.vatVoluntaryThresholdAed).toBe(187500);
    expect(RATES.vatReturnDueDays).toBe(28);
    expect(RATES.ctZeroBandAed).toBe(375000);
    expect(RATES.ctHeadlineRate).toBe(0.09);
    expect(RATES.ctFilingMonths).toBe(9);
    expect(RATES.sbrRevenueCapAed).toBe(3000000);
    expect(RATES.sbrLastPeriodEnd).toBe("2029-12-31");
    expect(RATES.qfzpDeMinimisAed).toBe(5000000);
    expect(RATES.qfzpDeMinimisRate).toBe(0.05);
    expect(RATES.taxLossOffsetCap).toBe(0.75);
    expect(RATES.gratuityDaysYear1to5).toBe(21);
    expect(RATES.gratuityDaysAfter5).toBe(30);
    expect(RATES.gratuityCapMonths).toBe(24);
    expect(RATES.labourMonthDays).toBe(30);
    expect(RATES.customsCommonRate).toBe(0.05);
    expect(RATES.gpssaEmployeeRate2023).toBe(0.11);
    expect(RATES.gpssaEmployerRate2023).toBe(0.15);
  });
});

describe("VAT arithmetic", () => {
  it("adds 5% to an exclusive price", () => {
    const result = vatOnExclusive(100);
    expect(result.vatFils).toBe(500);
    expect(result.grossFils).toBe(10500);
    expect(result.netFils).toBe(10000);
  });

  it("extracts 5% from an inclusive price", () => {
    const result = vatOnInclusive(105);
    expect(result.netFils).toBe(10000);
    expect(result.vatFils).toBe(500);
    expect(result.grossFils).toBe(10500);
  });

  it("round-trips an awkward inclusive amount to the nearest fil", () => {
    const result = vatOnInclusive(100);
    expect(result.netFils + result.vatFils).toBe(10000);
    expect(result.vatFils).toBe(Math.round(10000 * 0.05 / 1.05));
  });

  it("nets output and input VAT", () => {
    const position = vatPosition(15000, 4000);
    expect(position.payableFils).toBe(1_100_000);
    expect(position.refundPosition).toBe(false);
    const refund = vatPosition(1000, 2500);
    expect(refund.refundPosition).toBe(true);
    expect(refund.payableFils).toBe(-150000);
  });

  it("places a business against the registration thresholds", () => {
    expect(vatRegistrationPosition(100000).status).toBe("below-voluntary");
    expect(vatRegistrationPosition(200000).status).toBe("voluntary-band");
    expect(vatRegistrationPosition(375000).status).toBe("voluntary-band");
    expect(vatRegistrationPosition(375000.01).status).toBe("mandatory");
  });
});

describe("educational VAT return", () => {
  it("nets Dubai and Ras Al Khaimah output against recoverable input", () => {
    const input = emptyVatReturn();
    input.standardRated.dubai = { amountAed: 200000, vatAed: 10000 };
    input.standardRated.rak = { amountAed: 20000, vatAed: 1000 };
    input.reverseChargeAmountAed = 30000;
    input.reverseChargeVatAed = 1500;
    input.standardExpensesAmountAed = 80000;
    input.standardExpensesVatAed = 4000;
    input.reverseChargeRecoverableAmountAed = 30000;
    input.reverseChargeRecoverableVatAed = 1500;
    const result = calculateVatReturn(input);
    expect(result.outputVatFils).toBe(aedToFils(12500));
    expect(result.recoverableVatFils).toBe(aedToFils(5500));
    expect(result.payableFils).toBe(aedToFils(7000));
    expect(result.warnings).toHaveLength(0);
  });
});

describe("corporate tax estimate", () => {
  const base = {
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
    totalRevenueForDeMinimisAed: 0,
    deMinimisFailed: false,
  };

  it("charges 9% only above AED 375,000", () => {
    const result = estimateCorporateTax(base);
    expect(result.method).toBe("standard");
    expect(result.taxFils).toBe(aedToFils(11250));
    expect(estimateCorporateTax({ ...base, taxableIncomeAed: 375000 }).taxFils).toBe(0);
    expect(estimateCorporateTax({ ...base, taxableIncomeAed: 0 }).taxFils).toBe(0);
  });

  it("treats an eligible Small Business Relief election as nil taxable income", () => {
    const result = estimateCorporateTax({ ...base, electSmallBusinessRelief: true });
    expect(result.method).toBe("small-business-relief");
    expect(result.taxFils).toBe(0);
  });

  it("refuses Small Business Relief after the extended end date", () => {
    const result = estimateCorporateTax({
      ...base,
      electSmallBusinessRelief: true,
      periodEnd: "2030-12-31",
    });
    expect(result.method).toBe("standard");
    expect(result.taxFils).toBe(aedToFils(11250));
  });

  it("taxes a qualifying free zone person at 9% on non-qualifying income with no zero band", () => {
    const result = estimateCorporateTax({
      ...base,
      qualifyingFreeZonePerson: true,
      taxableIncomeAed: 400000,
      qualifyingIncomeAed: 250000,
      nonQualifyingRevenueAed: 40000,
      totalRevenueForDeMinimisAed: 2000000,
    });
    expect(result.method).toBe("qualifying-free-zone");
    expect(result.deMinimisOk).toBe(true);
    expect(result.taxFils).toBe(aedToFils(13500));
    expect(deMinimisSatisfied(40000, 2000000)).toBe(true);
    expect(deMinimisSatisfied(200000, 2000000)).toBe(false);
  });
});

describe("gratuity", () => {
  it("pays nothing before one year", () => {
    const result = estimateGratuity({
      basicMonthlyAed: 8000,
      serviceDays: 300,
      unpaidDays: 0,
      nationality: "foreign",
      fullTime: true,
    });
    expect(result.gratuityFils).toBe(0);
  });

  it("uses 21 days of basic wage for one full year", () => {
    const result = estimateGratuity({
      basicMonthlyAed: 8000,
      serviceDays: 365,
      unpaidDays: 0,
      nationality: "foreign",
      fullTime: true,
    });
    expect(result.gratuityFils).toBe(aedToFils(5600));
  });

  it("uses 30 days after the fifth year and caps at 24 months of basic wage", () => {
    const six = estimateGratuity({
      basicMonthlyAed: 9000,
      serviceDays: 365 * 6,
      unpaidDays: 0,
      nationality: "foreign",
      fullTime: true,
    });
    expect(six.gratuityFils).toBe(aedToFils(40500));
    const long = estimateGratuity({
      basicMonthlyAed: 9000,
      serviceDays: 365 * 40,
      unpaidDays: 0,
      nationality: "foreign",
      fullTime: true,
    });
    expect(long.capped).toBe(true);
    expect(long.gratuityFils).toBe(aedToFils(9000 * 24));
  });

  it("excludes unpaid days and does not use the foreign formula for UAE nationals", () => {
    const reduced = estimateGratuity({
      basicMonthlyAed: 8000,
      serviceDays: 365 + 10,
      unpaidDays: 10,
      nationality: "foreign",
      fullTime: true,
    });
    expect(reduced.gratuityFils).toBe(aedToFils(5600));
    const national = estimateGratuity({
      basicMonthlyAed: 8000,
      serviceDays: 800,
      unpaidDays: 0,
      nationality: "uae",
      fullTime: true,
    });
    expect(national.applies).toBe(false);
  });
});

describe("other toolkit maths", () => {
  it("computes profit, margin, markup and break-even", () => {
    expect(netProfit(1000, 400, 300)).toBe(aedToFils(300));
    expect(profitMargin(aedToFils(300), 1000)).toBeCloseTo(0.3);
    const even = breakEven(30000, 100, 40);
    expect(even.units).toBe(500);
  });

  it("spreads straight-line depreciation across the cost and stops at residual value", () => {
    const schedule = straightLineDepreciation(10000, 1000, 3);
    const charges = schedule.reduce((sum, year) => sum + year.chargeFils, 0);
    expect(charges).toBe(aedToFils(9000));
    expect(schedule[2].closingBookFils).toBe(aedToFils(1000));
  });

  it("declines the book value without going below residual", () => {
    const schedule = decliningBalanceDepreciation(10000, 0.4, 8, 2000);
    expect(schedule[0].chargeFils).toBe(aedToFils(4000));
    expect(schedule.at(-1)?.closingBookFils).toBeGreaterThanOrEqual(aedToFils(2000));
  });

  it("builds landed cost with recoverable import VAT kept out of inventory", () => {
    const result = landedCost({
      cifAed: 100000,
      dutyRate: 0.05,
      extraFreightAed: 0,
      extraInsuranceAed: 0,
      otherAed: 0,
      vatRecoverable: true,
    });
    expect(result.dutyFils).toBe(aedToFils(5000));
    expect(result.importVatFils).toBe(aedToFils(5250));
    expect(result.inventoryCostFils).toBe(aedToFils(105000));
    expect(result.cashOutFils).toBe(aedToFils(110250));
  });

  it("measures working capital, ratios, ROI and budget variance", () => {
    const capital = workingCapital({
      cashAed: 40000,
      receivablesAed: 20000,
      inventoryAed: 10000,
      otherCurrentAssetsAed: 0,
      currentLiabilitiesAed: 30000,
    });
    expect(capital.workingCapitalFils).toBe(aedToFils(40000));
    expect(capital.currentRatio).toBeCloseTo(70 / 30);
    expect(capital.quickRatio).toBeCloseTo(2);
    expect(roi(25000, 100000)).toBeCloseTo(0.25);
    const ratios = financialRatios({
      revenueAed: 200000,
      cogsAed: 80000,
      netProfitAed: 40000,
      currentAssetsAed: 70000,
      inventoryAed: 10000,
      currentLiabilitiesAed: 30000,
      totalLiabilitiesAed: 50000,
      equityAed: 100000,
    });
    expect(ratios.grossMargin).toBeCloseTo(0.6);
    expect(ratios.netMargin).toBeCloseTo(0.2);
    expect(ratios.debtToEquity).toBeCloseTo(0.5);
    const budget = budgetVariance([
      { name: "Sales", budgetAed: 100, actualAed: 120, kind: "income" },
      { name: "Rent", budgetAed: 50, actualAed: 40, kind: "expense" },
    ]);
    expect(budget.incomeVarianceFils).toBe(aedToFils(20));
    expect(budget.expenseVarianceFils).toBe(aedToFils(-10));
  });

  it("separates GPSSA from expatriate gratuity accrual", () => {
    const expat = estimatePayroll({
      basicAed: 9000,
      allowancesAed: 3000,
      emiratiPrivateSectorLaw57: false,
      pensionableAed: 0,
      yearsOfServiceForGratuityRate: 2,
    });
    expect(expat.employeePensionFils).toBe(0);
    expect(expat.netPayFils).toBe(aedToFils(12000));
    expect(expat.monthlyGratuityAccrualFils).toBe(Math.round((aedToFils(9000) / 30) * 21 / 12));

    const emirati = estimatePayroll({
      basicAed: 10000,
      allowancesAed: 2000,
      emiratiPrivateSectorLaw57: true,
      pensionableAed: 10000,
      yearsOfServiceForGratuityRate: 1,
    });
    expect(emirati.employeePensionFils).toBe(aedToFils(1100));
    expect(emirati.governmentSupportFils).toBe(aedToFils(250));
    expect(emirati.employerPensionFils).toBe(aedToFils(1250));
    expect(emirati.monthlyGratuityAccrualFils).toBe(0);
  });

  it("costs inventory under FIFO and weighted average", () => {
    const lots = [
      { units: 10, unitCostAed: 5 },
      { units: 10, unitCostAed: 8 },
    ];
    expect(fifoCost(lots, 12)?.cogsFils).toBe(aedToFils(66));
    expect(weightedAverageCost(lots)?.averageFils).toBe(aedToFils(6.5));
    expect(fifoCost(lots, 30)).toBeNull();
  });
});

describe("compliance dates", () => {
  it("puts VAT 28 days after the period end and corporate tax nine months after year end", () => {
    expect(vatDueDate("2026-03-31")).toBe("2026-04-28");
    expect(vatDueDate("2026-06-30")).toBe("2026-07-28");
    expect(vatDueDate("2026-12-31")).toBe("2027-01-28");
    expect(corporateTaxDueDate("2026-12-31")).toBe("2027-09-30");
    expect(corporateTaxDueDate("2026-03-31")).toBe("2026-12-31");
  });
});
