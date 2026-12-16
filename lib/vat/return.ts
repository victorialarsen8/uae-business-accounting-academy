import { aedToFils } from "@/lib/money";

export const EMIRATES = [
  { id: "abu-dhabi", label: "Abu Dhabi" },
  { id: "dubai", label: "Dubai" },
  { id: "sharjah", label: "Sharjah" },
  { id: "ajman", label: "Ajman" },
  { id: "uaq", label: "Umm Al Quwain" },
  { id: "rak", label: "Ras Al Khaimah" },
  { id: "fujairah", label: "Fujairah" },
] as const;

export type EmirateId = (typeof EMIRATES)[number]["id"];

export interface VatReturnInput {
  standardRated: Record<EmirateId, { amountAed: number; vatAed: number }>;
  touristRefundsVatAed: number;
  reverseChargeAmountAed: number;
  reverseChargeVatAed: number;
  zeroRatedAed: number;
  exemptAed: number;
  importsAmountAed: number;
  importsVatAed: number;
  importAdjustmentsAmountAed: number;
  importAdjustmentsVatAed: number;
  standardExpensesAmountAed: number;
  standardExpensesVatAed: number;
  reverseChargeRecoverableAmountAed: number;
  reverseChargeRecoverableVatAed: number;
}

export interface VatReturnResult {
  outputVatFils: number;
  recoverableVatFils: number;
  payableFils: number;
  warnings: string[];
  box1AmountFils: number;
  box1VatFils: number;
}

export function emptyVatReturn(): VatReturnInput {
  const standardRated = Object.fromEntries(
    EMIRATES.map((emirate) => [emirate.id, { amountAed: 0, vatAed: 0 }]),
  ) as VatReturnInput["standardRated"];
  return {
    standardRated,
    touristRefundsVatAed: 0,
    reverseChargeAmountAed: 0,
    reverseChargeVatAed: 0,
    zeroRatedAed: 0,
    exemptAed: 0,
    importsAmountAed: 0,
    importsVatAed: 0,
    importAdjustmentsAmountAed: 0,
    importAdjustmentsVatAed: 0,
    standardExpensesAmountAed: 0,
    standardExpensesVatAed: 0,
    reverseChargeRecoverableAmountAed: 0,
    reverseChargeRecoverableVatAed: 0,
  };
}

/**
 * Educational VAT 201-style totals from the FTA VAT Returns User Guide (August 2021).
 * Box numbers in the live EmaraTax screen must be checked against the current form.
 * Nothing here is submitted.
 */
export function calculateVatReturn(input: VatReturnInput): VatReturnResult {
  const warnings: string[] = [];
  let box1AmountFils = 0;
  let box1VatFils = 0;
  for (const emirate of EMIRATES) {
    const row = input.standardRated[emirate.id];
    box1AmountFils += aedToFils(row.amountAed);
    box1VatFils += aedToFils(row.vatAed);
    const expected = Math.round(aedToFils(row.amountAed) * 0.05);
    const actual = aedToFils(row.vatAed);
    if (row.amountAed !== 0 && Math.abs(expected - actual) > 1) {
      warnings.push(`${emirate.label} standard-rated VAT is not 5% of the net amount (nearest fil). Check the amount.`);
    }
  }

  const outputVatFils =
    box1VatFils +
    aedToFils(input.touristRefundsVatAed) +
    aedToFils(input.reverseChargeVatAed) +
    aedToFils(input.importsVatAed) +
    aedToFils(input.importAdjustmentsVatAed);

  const recoverableVatFils =
    aedToFils(input.standardExpensesVatAed) + aedToFils(input.reverseChargeRecoverableVatAed);

  if (input.zeroRatedAed < 0 || input.exemptAed < 0) {
    warnings.push("Zero-rated and exempt amounts are normally reported as positive supplies. Adjustments belong on the adjustment lines.");
  }
  if (input.reverseChargeRecoverableVatAed > input.reverseChargeVatAed + input.importsVatAed + input.importAdjustmentsVatAed) {
    warnings.push("Recoverable reverse-charge VAT is higher than the output VAT declared on reverse charge and imports. The 2021 guide says you cannot recover more than the VAT you declared on those supplies.");
  }

  return {
    outputVatFils,
    recoverableVatFils,
    payableFils: outputVatFils - recoverableVatFils,
    warnings,
    box1AmountFils,
    box1VatFils,
  };
}
