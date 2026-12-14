import { RATES, aedToFils, filsToAed } from "@/lib/money";

export interface VatBreakdown {
  netFils: number;
  vatFils: number;
  grossFils: number;
  rate: number;
}

export function vatOnExclusive(netAed: number, rate = RATES.vatStandardRate): VatBreakdown {
  const netFils = aedToFils(netAed);
  const vatFils = Math.round(netFils * rate);
  return { netFils, vatFils, grossFils: netFils + vatFils, rate };
}

export function vatOnInclusive(grossAed: number, rate = RATES.vatStandardRate): VatBreakdown {
  const grossFils = aedToFils(grossAed);
  const vatFils = Math.round((grossFils * rate) / (1 + rate));
  return { netFils: grossFils - vatFils, vatFils, grossFils, rate };
}

export interface VatPosition {
  outputVatFils: number;
  recoverableInputVatFils: number;
  payableFils: number;
  refundPosition: boolean;
}

export function vatPosition(outputVatAed: number, recoverableInputVatAed: number): VatPosition {
  const outputVatFils = aedToFils(outputVatAed);
  const recoverableInputVatFils = aedToFils(recoverableInputVatAed);
  const payableFils = outputVatFils - recoverableInputVatFils;
  return {
    outputVatFils,
    recoverableInputVatFils,
    payableFils,
    refundPosition: payableFils < 0,
  };
}

export interface ThresholdStatus {
  totalFils: number;
  mandatoryFils: number;
  voluntaryFils: number;
  status: "below-voluntary" | "voluntary-band" | "mandatory";
  headroomToMandatoryFils: number;
}

export function vatRegistrationPosition(taxableSuppliesAndImportsAed: number): ThresholdStatus {
  const totalFils = aedToFils(taxableSuppliesAndImportsAed);
  const mandatoryFils = aedToFils(RATES.vatMandatoryThresholdAed);
  const voluntaryFils = aedToFils(RATES.vatVoluntaryThresholdAed);
  const status =
    totalFils > mandatoryFils ? "mandatory" : totalFils > voluntaryFils ? "voluntary-band" : "below-voluntary";
  return {
    totalFils,
    mandatoryFils,
    voluntaryFils,
    status,
    headroomToMandatoryFils: mandatoryFils - totalFils,
  };
}

export interface CorporateTaxInput {
  taxableIncomeAed: number;
  revenueAed: number;
  periodEnd: string;
  electSmallBusinessRelief: boolean;
  residentTaxablePerson: boolean;
  priorPeriodsWithinCap: boolean;
  memberOfLargeMneGroup: boolean;
  qualifyingFreeZonePerson: boolean;
  qualifyingIncomeAed: number;
  nonQualifyingRevenueAed: number;
  totalRevenueForDeMinimisAed: number;
  deMinimisFailed: boolean;
}

export interface CorporateTaxResult {
  taxFils: number;
  method: "small-business-relief" | "qualifying-free-zone" | "standard" | "standard-after-losing-qfzp";
  zeroBandFils: number;
  taxedAtHeadlineFils: number;
  notes: string[];
  sbrEligible: boolean;
  deMinimisOk: boolean | null;
}

export function smallBusinessReliefEligible(input: Pick<
  CorporateTaxInput,
  | "revenueAed"
  | "periodEnd"
  | "residentTaxablePerson"
  | "priorPeriodsWithinCap"
  | "memberOfLargeMneGroup"
  | "qualifyingFreeZonePerson"
>): { eligible: boolean; notes: string[] } {
  const notes: string[] = [];
  if (!input.residentTaxablePerson) notes.push("Small Business Relief is for a resident taxable person.");
  if (input.qualifyingFreeZonePerson) notes.push("A Qualifying Free Zone Person cannot elect Small Business Relief.");
  if (input.memberOfLargeMneGroup) {
    notes.push("A member of a multinational group that is excluded from the relief cannot elect it. Confirm the current Cabinet definition.");
  }
  if (input.revenueAed > RATES.sbrRevenueCapAed) {
    notes.push(`Revenue is above AED ${RATES.sbrRevenueCapAed.toLocaleString("en-US")}.`);
  }
  if (!input.priorPeriodsWithinCap) {
    notes.push("Revenue must also have been at or below the cap in previous tax periods.");
  }
  if (input.periodEnd > RATES.sbrLastPeriodEnd) {
    notes.push(`The relief, as extended by Ministerial Decision No. 131 of 2026, applies to tax periods ending on or before ${RATES.sbrLastPeriodEnd}.`);
  }
  return { eligible: notes.length === 0, notes };
}

export function deMinimisSatisfied(nonQualifyingRevenueAed: number, totalRevenueAed: number): boolean {
  if (totalRevenueAed < 0 || nonQualifyingRevenueAed < 0) return false;
  const cap = Math.min(RATES.qfzpDeMinimisAed, totalRevenueAed * RATES.qfzpDeMinimisRate);
  return nonQualifyingRevenueAed <= cap + 1e-9;
}

export function estimateCorporateTax(input: CorporateTaxInput): CorporateTaxResult {
  const notes: string[] = [
    "This is an educational estimate of the federal corporate tax on taxable income. It is not an EmaraTax filing and it does not calculate Pillar Two top-up tax.",
  ];
  const sbr = smallBusinessReliefEligible(input);

  if (input.electSmallBusinessRelief) {
    if (sbr.eligible) {
      notes.push("Small Business Relief is elected and the answers you entered meet the conditions this calculator can see. Taxable income is treated as nil. You still register, file, and keep records.");
      return {
        taxFils: 0,
        method: "small-business-relief",
        zeroBandFils: 0,
        taxedAtHeadlineFils: 0,
        notes,
        sbrEligible: true,
        deMinimisOk: null,
      };
    }
    notes.push("Small Business Relief was elected but the conditions entered are not met, so the estimate uses the ordinary rates.");
    notes.push(...sbr.notes);
  }

  if (input.qualifyingFreeZonePerson && !input.deMinimisFailed) {
    const ok = deMinimisSatisfied(input.nonQualifyingRevenueAed, input.totalRevenueForDeMinimisAed);
    if (ok) {
      const nonQualifyingIncomeFils = Math.max(0, aedToFils(input.taxableIncomeAed - input.qualifyingIncomeAed));
      const taxFils = Math.round(nonQualifyingIncomeFils * RATES.ctHeadlineRate);
      notes.push("Qualifying income is estimated at 0%. Taxable income that is not qualifying income is estimated at 9%, with no AED 375,000 zero band on that slice.");
      notes.push("De minimis uses the revenue figures you entered. Exclusions in the Cabinet rules can change the test. This is not a QFZP opinion.");
      return {
        taxFils,
        method: "qualifying-free-zone",
        zeroBandFils: 0,
        taxedAtHeadlineFils: nonQualifyingIncomeFils,
        notes,
        sbrEligible: sbr.eligible,
        deMinimisOk: true,
      };
    }
    notes.push("The de minimis figures entered are above the lower of 5% of total revenue and AED 5,000,000. The estimate falls back to ordinary rates because QFZP status would be lost. Confirm the exclusions before you rely on that.");
  }

  const incomeFils = aedToFils(input.taxableIncomeAed);
  const bandFils = aedToFils(RATES.ctZeroBandAed);
  const zeroBandFils = Math.min(Math.max(incomeFils, 0), bandFils);
  const taxedAtHeadlineFils = Math.max(incomeFils - bandFils, 0);
  const taxFils = Math.round(taxedAtHeadlineFils * RATES.ctHeadlineRate);
  if (incomeFils < 0) {
    notes.push("A loss does not create a cash refund in this estimate. Loss carry-forward has its own conditions, including a 75% offset cap in a later profitable period.");
  }
  notes.push("The AED 375,000 band is applied once to the person for the tax period, not once per activity. Artificial separation is an anti-abuse risk.");
  return {
    taxFils,
    method: input.qualifyingFreeZonePerson ? "standard-after-losing-qfzp" : "standard",
    zeroBandFils,
    taxedAtHeadlineFils,
    notes,
    sbrEligible: sbr.eligible,
    deMinimisOk: input.qualifyingFreeZonePerson ? false : null,
  };
}

export function grossProfit(revenueAed: number, cogsAed: number): number {
  return aedToFils(revenueAed) - aedToFils(cogsAed);
}

export function netProfit(revenueAed: number, cogsAed: number, operatingExpensesAed: number): number {
  return grossProfit(revenueAed, cogsAed) - aedToFils(operatingExpensesAed);
}

export function profitMargin(netProfitFils: number, revenueAed: number): number | null {
  const revenue = aedToFils(revenueAed);
  if (revenue === 0) return null;
  return netProfitFils / revenue;
}

export function markupOnCost(profitFils: number, costAed: number): number | null {
  const cost = aedToFils(costAed);
  if (cost === 0) return null;
  return profitFils / cost;
}

export interface BreakEven {
  contributionFils: number;
  units: number | null;
  salesFils: number | null;
  note: string;
}

export function breakEven(fixedCostsAed: number, priceAed: number, variableCostAed: number): BreakEven {
  const contribution = aedToFils(priceAed) - aedToFils(variableCostAed);
  const fixed = aedToFils(fixedCostsAed);
  if (contribution <= 0) {
    return {
      contributionFils: contribution,
      units: null,
      salesFils: null,
      note: "Each unit must contribute more than its variable cost. Otherwise no sales volume covers the fixed costs.",
    };
  }
  const units = fixed / contribution;
  return {
    contributionFils: contribution,
    units,
    salesFils: Math.round(units * aedToFils(priceAed)),
    note: "Break-even units = fixed costs ÷ (price − variable cost). This ignores VAT, which is usually not part of profit if it is collected for the FTA.",
  };
}

export interface DepreciationYear {
  year: number;
  chargeFils: number;
  closingBookFils: number;
}

export function straightLineDepreciation(costAed: number, residualAed: number, years: number): DepreciationYear[] {
  if (years <= 0) throw new Error("Useful life must be at least one year.");
  const depreciable = aedToFils(costAed) - aedToFils(residualAed);
  if (depreciable < 0) throw new Error("Residual value cannot exceed cost.");
  const base = Math.floor(depreciable / years);
  let remainder = depreciable - base * years;
  let book = aedToFils(costAed);
  const schedule: DepreciationYear[] = [];
  for (let year = 1; year <= years; year += 1) {
    const extra = remainder > 0 ? 1 : 0;
    if (extra) remainder -= 1;
    const charge = base + extra;
    book -= charge;
    schedule.push({ year, chargeFils: charge, closingBookFils: book });
  }
  return schedule;
}

export function decliningBalanceDepreciation(costAed: number, rate: number, years: number, residualAed = 0): DepreciationYear[] {
  if (rate <= 0 || rate >= 1) throw new Error("Declining-balance rate must be between 0 and 1.");
  if (years <= 0) throw new Error("Useful life must be at least one year.");
  const floor = aedToFils(residualAed);
  let book = aedToFils(costAed);
  const schedule: DepreciationYear[] = [];
  for (let year = 1; year <= years; year += 1) {
    const raw = Math.round(book * rate);
    const charge = Math.min(raw, Math.max(book - floor, 0));
    book -= charge;
    schedule.push({ year, chargeFils: charge, closingBookFils: book });
  }
  return schedule;
}

export interface ForecastMonth {
  label: string;
  inflowAed: number;
  outflowAed: number;
  closingFils: number;
}

export function cashForecast(openingAed: number, months: { label: string; inflowAed: number; outflowAed: number }[]): ForecastMonth[] {
  let running = aedToFils(openingAed);
  return months.map((month) => {
    running += aedToFils(month.inflowAed) - aedToFils(month.outflowAed);
    return { ...month, closingFils: running };
  });
}

export interface LandedCost {
  dutyFils: number;
  importVatFils: number;
  inventoryCostFils: number;
  cashOutFils: number;
  note: string;
}

export function landedCost(input: {
  cifAed: number;
  dutyRate: number;
  extraFreightAed: number;
  extraInsuranceAed: number;
  otherAed: number;
  vatRecoverable: boolean;
}): LandedCost {
  const cif = aedToFils(input.cifAed);
  const dutyFils = Math.round(cif * input.dutyRate);
  const extra = aedToFils(input.extraFreightAed) + aedToFils(input.extraInsuranceAed) + aedToFils(input.otherAed);
  const importVatFils = Math.round((cif + dutyFils) * RATES.vatStandardRate);
  const inventoryCostFils = cif + dutyFils + extra + (input.vatRecoverable ? 0 : importVatFils);
  const cashOutFils = cif + dutyFils + extra + importVatFils;
  return {
    dutyFils,
    importVatFils,
    inventoryCostFils,
    cashOutFils,
    note: "Educational default: customs duty on the CIF value, and import VAT at 5% on CIF plus duty. Excise, HS-code exemptions and designated-zone suspensions are not applied. Confirm the customs value.",
  };
}

export function roi(gainAed: number, investedAed: number): number | null {
  const invested = aedToFils(investedAed);
  if (invested === 0) return null;
  return aedToFils(gainAed) / invested;
}

export interface GratuityInput {
  basicMonthlyAed: number;
  serviceDays: number;
  unpaidDays: number;
  nationality: "foreign" | "uae";
  fullTime: boolean;
  hoursRatio?: number;
}

export interface GratuityResult {
  applies: boolean;
  gratuityFils: number;
  uncappedFils: number;
  capped: boolean;
  dailyBasicFils: number;
  serviceDaysUsed: number;
  message: string;
}

export function estimateGratuity(input: GratuityInput): GratuityResult {
  if (input.nationality === "uae") {
    return {
      applies: false,
      gratuityFils: 0,
      uncappedFils: 0,
      capped: false,
      dailyBasicFils: 0,
      serviceDaysUsed: 0,
      message:
        "A UAE national worker's end-of-service benefit follows the pensions and social security legislation, not the foreign-worker gratuity formula in Article 51.",
    };
  }
  if (!input.fullTime && (input.hoursRatio === undefined || input.hoursRatio <= 0)) {
    return {
      applies: false,
      gratuityFils: 0,
      uncappedFils: 0,
      capped: false,
      dailyBasicFils: 0,
      serviceDaysUsed: 0,
      message:
        "Part-time and other patterns use a proportion of the full-time benefit under Cabinet Resolution No. 1 of 2022. Enter the contract hours as a fraction of full-time hours.",
    };
  }

  const serviceDaysUsed = Math.max(0, Math.floor(input.serviceDays) - Math.floor(input.unpaidDays));
  const dailyBasicFils = aedToFils(input.basicMonthlyAed) / RATES.labourMonthDays;
  if (serviceDaysUsed < RATES.gratuityMinServiceDays) {
    return {
      applies: true,
      gratuityFils: 0,
      uncappedFils: 0,
      capped: false,
      dailyBasicFils,
      serviceDaysUsed,
      message: "A foreign full-time worker with less than one year of continuous service is not entitled to this gratuity. Unpaid absence days are excluded.",
    };
  }

  const years = serviceDaysUsed / RATES.labourYearDays;
  const first = Math.min(years, 5);
  const rest = Math.max(0, years - 5);
  const daysOfPay = first * RATES.gratuityDaysYear1to5 + rest * RATES.gratuityDaysAfter5;
  let uncapped = Math.round(daysOfPay * dailyBasicFils);
  const ratio = input.fullTime ? 1 : Math.min(input.hoursRatio ?? 1, 1);
  uncapped = Math.round(uncapped * ratio);
  const cap = aedToFils(input.basicMonthlyAed) * RATES.gratuityCapMonths;
  const capped = uncapped > cap;
  return {
    applies: true,
    gratuityFils: Math.min(uncapped, cap),
    uncappedFils: uncapped,
    capped,
    dailyBasicFils,
    serviceDaysUsed,
    message: capped
      ? "The Article 51 cap is applied here as 24 months of basic wage. Allowances are excluded from the wage used in this formula."
      : "Calculated on basic wage only: 21 days per year for the first five years, then 30 days per year, using a 30-day month. Allowances are excluded.",
  };
}

export interface WorkingCapital {
  workingCapitalFils: number;
  currentRatio: number | null;
  quickRatio: number | null;
}

export function workingCapital(input: {
  cashAed: number;
  receivablesAed: number;
  inventoryAed: number;
  otherCurrentAssetsAed: number;
  currentLiabilitiesAed: number;
}): WorkingCapital {
  const currentAssets =
    aedToFils(input.cashAed) +
    aedToFils(input.receivablesAed) +
    aedToFils(input.inventoryAed) +
    aedToFils(input.otherCurrentAssetsAed);
  const currentLiabilities = aedToFils(input.currentLiabilitiesAed);
  const quickAssets = currentAssets - aedToFils(input.inventoryAed);
  return {
    workingCapitalFils: currentAssets - currentLiabilities,
    currentRatio: currentLiabilities === 0 ? null : currentAssets / currentLiabilities,
    quickRatio: currentLiabilities === 0 ? null : quickAssets / currentLiabilities,
  };
}

export interface RatioSet {
  grossMargin: number | null;
  netMargin: number | null;
  currentRatio: number | null;
  quickRatio: number | null;
  debtToEquity: number | null;
}

export function financialRatios(input: {
  revenueAed: number;
  cogsAed: number;
  netProfitAed: number;
  currentAssetsAed: number;
  inventoryAed: number;
  currentLiabilitiesAed: number;
  totalLiabilitiesAed: number;
  equityAed: number;
}): RatioSet {
  const revenue = aedToFils(input.revenueAed);
  const equity = aedToFils(input.equityAed);
  const currentLiabilities = aedToFils(input.currentLiabilitiesAed);
  const currentAssets = aedToFils(input.currentAssetsAed);
  return {
    grossMargin: revenue === 0 ? null : (revenue - aedToFils(input.cogsAed)) / revenue,
    netMargin: revenue === 0 ? null : aedToFils(input.netProfitAed) / revenue,
    currentRatio: currentLiabilities === 0 ? null : currentAssets / currentLiabilities,
    quickRatio:
      currentLiabilities === 0 ? null : (currentAssets - aedToFils(input.inventoryAed)) / currentLiabilities,
    debtToEquity: equity === 0 ? null : aedToFils(input.totalLiabilitiesAed) / equity,
  };
}

export interface BudgetLineResult {
  name: string;
  budgetFils: number;
  actualFils: number;
  varianceFils: number;
}

export function budgetVariance(lines: { name: string; budgetAed: number; actualAed: number; kind: "income" | "expense" }[]): {
  lines: BudgetLineResult[];
  incomeVarianceFils: number;
  expenseVarianceFils: number;
} {
  let incomeVarianceFils = 0;
  let expenseVarianceFils = 0;
  const results = lines.map((line) => {
    const budgetFils = aedToFils(line.budgetAed);
    const actualFils = aedToFils(line.actualAed);
    const varianceFils = actualFils - budgetFils;
    if (line.kind === "income") incomeVarianceFils += varianceFils;
    else expenseVarianceFils += varianceFils;
    return { name: line.name, budgetFils, actualFils, varianceFils };
  });
  return { lines: results, incomeVarianceFils, expenseVarianceFils };
}

export interface PayrollEstimate {
  grossFils: number;
  employeePensionFils: number;
  employerPensionFils: number;
  governmentSupportFils: number;
  monthlyGratuityAccrualFils: number;
  netPayFils: number;
  employerCostFils: number;
  notes: string[];
}

export function estimatePayroll(input: {
  basicAed: number;
  allowancesAed: number;
  emiratiPrivateSectorLaw57: boolean;
  pensionableAed: number;
  yearsOfServiceForGratuityRate: number;
}): PayrollEstimate {
  const notes: string[] = [];
  const grossFils = aedToFils(input.basicAed + input.allowancesAed);
  let employeePensionFils = 0;
  let employerPensionFils = 0;
  let governmentSupportFils = 0;
  let monthlyGratuityAccrualFils = 0;

  if (input.emiratiPrivateSectorLaw57) {
    let pensionable = aedToFils(input.pensionableAed);
    if (input.pensionableAed < RATES.gpssaPrivateMinAed) {
      notes.push("The MOHRE/GPSSA guideline for private-sector Law 57 contributions describes a minimum contribution salary of AED 3,000. Confirm the salary that must be used.");
    }
    if (input.pensionableAed > RATES.gpssaPrivateMaxAed) {
      notes.push("Private-sector contribution salary under that guideline is capped at AED 70,000. The estimate uses the cap.");
      pensionable = aedToFils(RATES.gpssaPrivateMaxAed);
    }
    employeePensionFils = Math.round(pensionable * RATES.gpssaEmployeeRate2023);
    const fullEmployer = Math.round(pensionable * RATES.gpssaEmployerRate2023);
    if (input.pensionableAed < RATES.gpssaSupportSalaryBelowAed) {
      governmentSupportFils = Math.round(pensionable * RATES.gpssaGovernmentSupportRate);
      employerPensionFils = fullEmployer - governmentSupportFils;
      notes.push("Where the contribution salary is below AED 20,000, the guideline says the government bears 2.5% of the private-sector employer share.");
    } else {
      employerPensionFils = fullEmployer;
    }
    notes.push("Law 57 of 2023 applies to Emiratis who joined the labour market for the first time on or after 31 October 2023. Earlier insured employees stay on Federal Law No. 7 of 1999. This calculator does not apply the 1999 split.");
    notes.push("There is no UAE personal income tax in this estimate. Pension is not income tax.");
  } else {
    const daily = aedToFils(input.basicAed) / RATES.labourMonthDays;
    const days = input.yearsOfServiceForGratuityRate > 5 ? RATES.gratuityDaysAfter5 : RATES.gratuityDaysYear1to5;
    monthlyGratuityAccrualFils = Math.round((daily * days) / 12);
    notes.push("Expatriate estimate: no GPSSA deduction. Monthly gratuity accrual uses basic wage only and the 21-day rate until five years, then the 30-day rate. The two-year cap is not re-forecast month by month.");
    notes.push("Wages in this classroom example are the cost to the company. WPS is how many private-sector wages must be paid. Confirm the current MOHRE timing rules before you rely on a payroll calendar.");
  }

  return {
    grossFils,
    employeePensionFils,
    employerPensionFils,
    governmentSupportFils,
    monthlyGratuityAccrualFils,
    netPayFils: grossFils - employeePensionFils,
    employerCostFils: grossFils + employerPensionFils + monthlyGratuityAccrualFils,
    notes,
  };
}

export function weightedAverageCost(lots: { units: number; unitCostAed: number }[]): { averageFils: number; totalFils: number; units: number } | null {
  const units = lots.reduce((sum, lot) => sum + lot.units, 0);
  if (units <= 0) return null;
  const totalFils = lots.reduce((sum, lot) => sum + Math.round(lot.units * aedToFils(lot.unitCostAed)), 0);
  return { units, totalFils, averageFils: Math.round(totalFils / units) };
}

export function fifoCost(lots: { units: number; unitCostAed: number }[], unitsSold: number): { cogsFils: number; remaining: { units: number; unitCostFils: number }[] } | null {
  if (unitsSold < 0) return null;
  let left = unitsSold;
  let cogsFils = 0;
  const remaining: { units: number; unitCostFils: number }[] = [];
  for (const lot of lots) {
    const unit = aedToFils(lot.unitCostAed);
    if (left <= 0) {
      remaining.push({ units: lot.units, unitCostFils: unit });
      continue;
    }
    const take = Math.min(lot.units, left);
    cogsFils += take * unit;
    left -= take;
    if (lot.units - take > 0) remaining.push({ units: lot.units - take, unitCostFils: unit });
  }
  if (left > 0) return null;
  return { cogsFils, remaining };
}

export { filsToAed };
