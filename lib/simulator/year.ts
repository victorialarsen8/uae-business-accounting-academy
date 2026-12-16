import companies from "@/content/simulator/companies.json";
import { estimateGratuity, straightLineDepreciation, vatOnExclusive, vatOnInclusive } from "@/lib/calculators";
import { A, CHART } from "@/lib/ledger/accounts";
import { assertBalanced, type JournalEntry, type JournalLine } from "@/lib/ledger/engine";
import { aedToFils } from "@/lib/money";

export interface CompanyProfile {
  id: string;
  name: string;
  activity: string;
  place: string;
  licenceAuthority: string;
  freeZone: boolean;
  emphasis: string;
  capitalAed: number;
  formationFeeAed: number;
  annualRentAed: number;
  equipmentAed: number;
  depreciationYears: number;
  monthlyGrossSalaryAed: number;
  monthlyBasicAed: number;
  salesStandardAed: number;
  salesZeroRatedAed: number;
  cogsAed: number;
  inventoryPurchasesLocalAed: number;
  importCifAed: number;
  dutyRate: number;
  serviceCostsAed: number;
  serviceCostsIncludeVat: boolean;
  bankChargesAed: number;
  shareholderLoanAed: number;
  fxLossAed: number;
  customerDepositGrossAed: number;
}

export interface DraftLine {
  accountId: string;
  debitAed: number;
  creditAed: number;
}

export interface SimChoice {
  id: string;
  label: string;
  memo: string;
  lines: DraftLine[];
  consequence: string;
  unbalanced?: boolean;
}

export interface SimStep {
  id: string;
  date: string;
  title: string;
  story: string;
  why: string;
  correct: SimChoice;
  mistakes: SimChoice[];
}

export const COMPANIES = companies as CompanyProfile[];

export function getCompany(id: string): CompanyProfile | undefined {
  return COMPANIES.find((company) => company.id === id);
}

function line(accountId: string, debitAed: number, creditAed: number): DraftLine {
  return { accountId, debitAed, creditAed };
}

function filsLines(lines: DraftLine[]): JournalLine[] {
  return lines.map((item) => ({
    accountId: item.accountId,
    debitFils: aedToFils(item.debitAed),
    creditFils: aedToFils(item.creditAed),
  }));
}

export function choiceToEntry(choice: SimChoice, id: string, date: string): JournalEntry {
  return { id, date, memo: choice.memo, lines: filsLines(choice.lines) };
}

function vatPair(netAed: number): { net: number; vat: number; gross: number } {
  const result = vatOnExclusive(netAed);
  return { net: result.netFils / 100, vat: result.vatFils / 100, gross: result.grossFils / 100 };
}

export function buildYear(profile: CompanyProfile): SimStep[] {
  const year = "2026";
  const formation = vatPair(profile.formationFeeAed);
  const rent = vatPair(profile.annualRentAed);
  const equipment = vatPair(profile.equipmentAed);
  const local = vatPair(profile.inventoryPurchasesLocalAed);
  const salary = profile.monthlyGrossSalaryAed * 12;
  const dep = straightLineDepreciation(profile.equipmentAed, 0, profile.depreciationYears);
  const depreciation = dep.reduce((sum, row) => sum + row.chargeFils, 0) / 100;
  const gratuity = estimateGratuity({
    basicMonthlyAed: profile.monthlyBasicAed,
    serviceDays: 365,
    unpaidDays: 0,
    nationality: "foreign",
    fullTime: true,
  });
  const eos = gratuity.gratuityFils / 100;
  const duty = Math.round(profile.importCifAed * profile.dutyRate * 100) / 100;
  const importInventory = profile.importCifAed + duty;
  const importVat = vatOnExclusive(importInventory).vatFils / 100;
  const importCash = importInventory + importVat;
  const salesVat = vatOnExclusive(profile.salesStandardAed);
  const salesGross = salesVat.grossFils / 100;
  const salesVatAed = salesVat.vatFils / 100;
  const zero = profile.salesZeroRatedAed;
  const receivable = salesGross + zero;
  const services = profile.serviceCostsIncludeVat ? vatPair(profile.serviceCostsAed) : { net: profile.serviceCostsAed, vat: 0, gross: profile.serviceCostsAed };
  const deposit = profile.customerDepositGrossAed
    ? vatOnInclusive(profile.customerDepositGrossAed)
    : null;
  const inventoryIn = profile.inventoryPurchasesLocalAed + importInventory;
  if (profile.cogsAed > inventoryIn) {
    throw new Error(`${profile.name} cost of goods sold exceeds inventory purchased.`);
  }

  const steps: SimStep[] = [];

  steps.push({
    id: "capital",
    date: `${year}-01-06`,
    title: "Shareholders pay in the capital",
    story: `${profile.name} opens a bank account in ${profile.place}. The shareholders transfer AED ${profile.capitalAed.toLocaleString("en-US")} as share capital. It is their money now belonging to the company. It is not revenue.`,
    why: "Capital increases cash and equity. Treating it as income would invent a profit and understate what the owners are owed as equity.",
    correct: {
      id: "correct",
      label: `Debit bank account, credit share capital AED ${profile.capitalAed.toLocaleString("en-US")}`,
      memo: "Share capital introduced",
      lines: [line(A.bank, profile.capitalAed, 0), line(A.capital, 0, profile.capitalAed)],
      consequence: "Cash and equity both rise. Profit is unchanged.",
    },
    mistakes: [
      {
        id: "as-revenue",
        label: "Credit revenue instead of share capital",
        memo: "Capital booked as sales",
        lines: [line(A.bank, profile.capitalAed, 0), line(A.sales, 0, profile.capitalAed)],
        consequence: "The entry balances, but profit is overstated and equity is in the wrong place. Reverse it, then credit share capital.",
      },
      {
        id: "one-sided",
        label: "Debit the bank account only",
        memo: "Capital, bank account side only",
        lines: [line(A.bank, profile.capitalAed, 0)],
        consequence: "A one-sided entry is rejected. Every dirham that enters an account has to come from another account.",
        unbalanced: true,
      },
    ],
  });

  steps.push({
    id: "formation",
    date: `${year}-01-12`,
    title: "Licence and formation fees",
    story: `${profile.licenceAuthority}. The classroom formation invoice is AED ${profile.formationFeeAed.toLocaleString("en-US")} plus 5% VAT. The company is treated as VAT-registered and the fee relates to taxable supplies, so the VAT is posted as recoverable input VAT. A real fee schedule is set by the licensing authority and is not quoted here.`,
    why: "The fee is a cost of starting, usually an expense. The VAT is not part of that expense when it is recoverable.",
    correct: {
      id: "correct",
      label: "Expense the net fee and recover the VAT",
      memo: "Trade licence and formation",
      lines: [line(A.formation, formation.net, 0), line(A.inputVat, formation.vat, 0), line(A.bank, 0, formation.gross)],
      consequence: "Profit falls by the net fee. Input VAT sits as an asset until the VAT return.",
    },
    mistakes: [
      {
        id: "gross-expense",
        label: "Expense the VAT-inclusive total",
        memo: "Formation including VAT expensed",
        lines: [line(A.formation, formation.gross, 0), line(A.bank, 0, formation.gross)],
        consequence: "It balances, but profit is too low and the recoverable VAT disappears. Reverse it and split the VAT.",
      },
    ],
  });

  steps.push({
    id: "rent",
    date: `${year}-01-15`,
    title: "Office rent for the year",
    story: `The office in ${profile.place} is used throughout ${year}. Annual rent AED ${profile.annualRentAed.toLocaleString("en-US")} plus 5% VAT is paid in full. This classroom posts the year as one summary. In the live books you would post each month.`,
    why: "Rent for space you have already used is an expense. A refundable deposit would be an asset. This invoice is rent, not a deposit.",
    correct: {
      id: "correct",
      label: "Expense the net rent and recover the VAT",
      memo: "Office rent for the year",
      lines: [line(A.rent, rent.net, 0), line(A.inputVat, rent.vat, 0), line(A.bank, 0, rent.gross)],
      consequence: "The year's occupancy hits profit. Cash falls by the gross amount.",
    },
    mistakes: [
      {
        id: "prepay-all",
        label: "Park the whole net rent in prepayments",
        memo: "Rent parked as a prepayment",
        lines: [line(A.prepay, rent.net, 0), line(A.inputVat, rent.vat, 0), line(A.bank, 0, rent.gross)],
        consequence: "It balances, but profit is too high because the year has been used. Move prepayments to rent expense.",
      },
    ],
  });

  steps.push({
    id: "equipment",
    date: `${year}-02-02`,
    title: "Equipment that will last several years",
    story: `The company buys equipment for AED ${profile.equipmentAed.toLocaleString("en-US")} plus 5% VAT. It expects to use it for ${profile.depreciationYears} years.`,
    why: "A long-lived asset is capitalised. The cost reaches profit through depreciation, not all on day one. Recoverable VAT is not part of the asset cost.",
    correct: {
      id: "correct",
      label: "Capitalise the net cost",
      memo: "Equipment purchased",
      lines: [line(A.equipment, equipment.net, 0), line(A.inputVat, equipment.vat, 0), line(A.bank, 0, equipment.gross)],
      consequence: "Cash falls, equipment rises, profit is unchanged until depreciation.",
    },
    mistakes: [
      {
        id: "expense-asset",
        label: "Expense the whole net amount today",
        memo: "Equipment expensed",
        lines: [line(A.formation, equipment.net, 0), line(A.inputVat, equipment.vat, 0), line(A.bank, 0, equipment.gross)],
        consequence: "It balances, but this year's profit is too low and the balance sheet hides the asset. Reverse the expense and debit equipment.",
      },
    ],
  });

  steps.push({
    id: "depreciation",
    date: `${year}-12-31`,
    title: "Depreciation",
    story: `Straight-line depreciation with no residual value spreads AED ${profile.equipmentAed.toLocaleString("en-US")} over ${profile.depreciationYears} years. This year's charge is AED ${depreciation.toLocaleString("en-US")}.`,
    why: "Depreciation moves part of the asset's cost into profit. It does not move cash.",
    correct: {
      id: "correct",
      label: "Debit depreciation, credit accumulated depreciation",
      memo: "Annual depreciation",
      lines: [line(A.dep, depreciation, 0), line(A.accumDep, 0, depreciation)],
      consequence: "Profit falls. The equipment's net book value falls. The bank account does not move.",
    },
    mistakes: [
      {
        id: "cash",
        label: "Credit the bank account, as if depreciation were a payment",
        memo: "Depreciation paid from the bank account",
        lines: [line(A.dep, depreciation, 0), line(A.bank, 0, depreciation)],
        consequence: "It balances, but cash is now wrong and the asset is not reduced. Reverse it and credit accumulated depreciation.",
      },
    ],
  });

  steps.push({
    id: "payroll",
    date: `${year}-12-28`,
    title: "Salaries paid through the year",
    story: `One foreign full-time employee is paid AED ${profile.monthlyGrossSalaryAed.toLocaleString("en-US")} a month gross, of which AED ${profile.monthlyBasicAed.toLocaleString("en-US")} is basic wage. The year's gross is posted as one summary. There is no personal income tax to withhold in this example.`,
    why: "Gross salary is an expense when the employee earns it. Paying it clears cash. End-of-service gratuity is a separate accrual.",
    correct: {
      id: "correct",
      label: "Debit salaries, credit bank account",
      memo: "Salaries and allowances paid",
      lines: [line(A.salaries, salary, 0), line(A.bank, 0, salary)],
      consequence: "Profit falls by the gross pay. Cash falls by the same amount.",
    },
    mistakes: [
      {
        id: "against-capital",
        label: "Charge the salary against share capital",
        memo: "Salary charged to capital",
        lines: [line(A.capital, salary, 0), line(A.bank, 0, salary)],
        consequence: "It balances, but profit ignores the cost and equity is reduced as if capital had been repaid. Reverse it and debit salaries.",
      },
    ],
  });

  steps.push({
    id: "eos",
    date: `${year}-12-31`,
    title: "End-of-service accrual",
    story: `The employee completes one year. Gratuity on the basic wage is 21/30 of one month, AED ${eos.toLocaleString("en-US")}. It has not been paid. UAE national pension is a different regime and is not used here.`,
    why: "The benefit builds as the employee serves. The expense belongs to this year even though the cash leaves later.",
    correct: {
      id: "correct",
      label: "Debit end-of-service expense, credit the provision",
      memo: "End-of-service accrual",
      lines: [line(A.eosExp, eos, 0), line(A.eos, 0, eos)],
      consequence: "Profit falls and a liability appears. Cash is unchanged.",
    },
    mistakes: [
      {
        id: "ignore",
        label: "Pay it from the bank account now, even though it was not paid",
        memo: "Gratuity paid early",
        lines: [line(A.eosExp, eos, 0), line(A.bank, 0, eos)],
        consequence: "The profit figure happens to be right, but cash and liabilities are wrong. Reverse the credit to the bank account and credit the provision.",
      },
    ],
  });

  if (profile.inventoryPurchasesLocalAed > 0) {
    steps.push({
      id: "local-purchase",
      date: `${year}-03-18`,
      title: "Local stock bought on credit",
      story: `A UAE supplier invoices AED ${profile.inventoryPurchasesLocalAed.toLocaleString("en-US")} plus 5% VAT. The company will pay later.`,
      why: "The purchase creates inventory and a payable. Recoverable VAT is not part of inventory cost.",
      correct: {
        id: "correct",
        label: "Debit inventory and input VAT, credit accounts payable",
        memo: "Local inventory purchased on credit",
        lines: [line(A.inventory, local.net, 0), line(A.inputVat, local.vat, 0), line(A.ap, 0, local.gross)],
        consequence: "Inventory and input VAT rise. A liability is recorded. Cash has not moved yet.",
      },
      mistakes: [
        {
          id: "expense",
          label: "Expense the stock immediately",
          memo: "Purchases expensed",
          lines: [line(A.cogs, local.net, 0), line(A.inputVat, local.vat, 0), line(A.ap, 0, local.gross)],
          consequence: "It balances, but unsold stock is missing from the balance sheet and profit is hit too early. Reverse the cost of goods and debit inventory. Cost of goods sold is recorded when the stock is sold.",
        },
      ],
    });
    steps.push({
      id: "pay-supplier",
      date: `${year}-04-20`,
      title: "Pay the local supplier",
      story: "The company pays the supplier the full VAT-inclusive invoice.",
      why: "Paying a payable reduces cash and the liability. It is not a second expense.",
      correct: {
        id: "correct",
        label: "Debit accounts payable, credit bank account",
        memo: "Supplier paid",
        lines: [line(A.ap, local.gross, 0), line(A.bank, 0, local.gross)],
        consequence: "The liability is cleared. Profit does not change again.",
      },
      mistakes: [
        {
          id: "second-expense",
          label: "Debit the expense again",
          memo: "Supplier payment expensed twice",
          lines: [line(A.cogs, local.gross, 0), line(A.bank, 0, local.gross)],
          consequence: "The payable is still open and profit is hit a second time. Reverse it and debit accounts payable.",
        },
      ],
    });
  }

  if (profile.importCifAed > 0) {
    steps.push({
      id: "import",
      date: `${year}-05-08`,
      title: "Import, customs duty and import VAT",
      story: `${profile.freeZone ? "Free-zone status is not treated as a duty or VAT exemption in this classroom. Confirm any designated-zone suspension before you copy these entries." : "The goods enter UAE circulation."} CIF value AED ${profile.importCifAed.toLocaleString("en-US")}. Educational customs duty at ${(profile.dutyRate * 100).toFixed(0)}% is AED ${duty.toLocaleString("en-US")}. Import VAT at 5% of CIF plus duty is AED ${importVat.toLocaleString("en-US")} and is treated as recoverable.`,
      why: "Duty becomes part of inventory cost. Recoverable import VAT does not. The HS code can change the duty. Alcohol, tobacco and exemptions are not used in this shipment.",
      correct: {
        id: "correct",
        label: "Inventory at CIF plus duty, input VAT separate",
        memo: "Imported inventory and import VAT",
        lines: [line(A.inventory, importInventory, 0), line(A.inputVat, importVat, 0), line(A.bank, 0, importCash)],
        consequence: "Stock includes duty. Input VAT is an asset. Cash leaves for the whole payment.",
      },
      mistakes: [
        {
          id: "vat-in-stock",
          label: "Add the import VAT into inventory as well",
          memo: "Import VAT buried in stock",
          lines: [line(A.inventory, importCash, 0), line(A.bank, 0, importCash)],
          consequence: "It balances, but recoverable VAT is stuck in stock and will distort margins. Reverse the extra and debit input VAT.",
        },
      ],
    });
  }

  if (profile.cogsAed > 0) {
    steps.push({
      id: "cogs",
      date: `${year}-12-31`,
      title: "Cost of the goods sold",
      story: `Stock purchased was AED ${inventoryIn.toLocaleString("en-US")} at cost. Goods that cost AED ${profile.cogsAed.toLocaleString("en-US")} were sold. The rest is still in the warehouse.`,
      why: "Profit compares sales with the cost of the units that left, not with everything you bought.",
      correct: {
        id: "correct",
        label: "Debit cost of goods sold, credit inventory",
        memo: "Cost of goods sold",
        lines: [line(A.cogs, profile.cogsAed, 0), line(A.inventory, 0, profile.cogsAed)],
        consequence: "Profit falls by the cost of units sold. Remaining stock stays on the balance sheet.",
      },
      mistakes: [
        {
          id: "all-stock",
          label: "Expense every unit purchased, including what is still in stock",
          memo: "All purchases written off",
          lines: [line(A.cogs, inventoryIn, 0), line(A.inventory, 0, inventoryIn)],
          consequence: "It balances, but profit is too low and the warehouse looks empty. Put the unsold units back into inventory.",
        },
      ],
    });
  }

  if (profile.serviceCostsAed > 0) {
    steps.push({
      id: "services",
      date: `${year}-09-30`,
      title: "Direct costs of delivering the work",
      story: profile.serviceCostsIncludeVat
        ? `UAE suppliers invoice AED ${profile.serviceCostsAed.toLocaleString("en-US")} plus 5% VAT for production, talent support or subcontracting. The cost is consumed this year.`
        : `Direct costs of AED ${profile.serviceCostsAed.toLocaleString("en-US")} are paid. This example has no VAT on the bill.`,
      why: "A cost of this year's jobs is an expense. It is not inventory if nothing was stored.",
      correct: {
        id: "correct",
        label: "Expense the net cost and recover any VAT",
        memo: "Direct service costs",
        lines: profile.serviceCostsIncludeVat
          ? [line(A.services, services.net, 0), line(A.inputVat, services.vat, 0), line(A.bank, 0, services.gross)]
          : [line(A.services, services.net, 0), line(A.bank, 0, services.gross)],
        consequence: "Profit falls by the net cost. Cash falls by the amount paid.",
      },
      mistakes: [
        {
          id: "capitalise",
          label: "Capitalise the net cost as equipment",
          memo: "Service costs capitalised",
          lines: profile.serviceCostsIncludeVat
            ? [line(A.equipment, services.net, 0), line(A.inputVat, services.vat, 0), line(A.bank, 0, services.gross)]
            : [line(A.equipment, services.net, 0), line(A.bank, 0, services.gross)],
          consequence: "It balances, but this year's profit is too high and the balance sheet shows an asset you do not have. Reverse it to the expense.",
        },
      ],
    });
  }

  steps.push({
    id: "sales",
    date: `${year}-11-30`,
    title: "Customer invoices",
    story: `Standard-rated supplies AED ${profile.salesStandardAed.toLocaleString("en-US")} plus 5% VAT${zero ? `, and zero-rated supplies AED ${zero.toLocaleString("en-US")} with no VAT` : ""}. Customers have not all paid yet. ${profile.freeZone ? "The free-zone company still charges VAT on these taxable supplies. A free-zone licence is not a VAT exemption." : "The place of supply for this work is in the UAE."}`,
    why: "Under accrual accounting, revenue is recorded when it is earned, and output VAT is a liability, not income.",
    correct: {
      id: "correct",
      label: "Debit receivables for the gross bill, credit revenue and output VAT",
      memo: "Customer invoices",
      lines: [
        line(A.ar, receivable, 0),
        line(A.sales, 0, profile.salesStandardAed),
        ...(zero ? [line(A.salesZero, 0, zero)] : []),
        ...(salesVatAed ? [line(A.outputVat, 0, salesVatAed)] : []),
      ],
      consequence: "Revenue excludes VAT. Output VAT is owed to the FTA. Receivables include the VAT the customer must pay.",
    },
    mistakes: [
      {
        id: "vat-as-income",
        label: "Credit the entire bill to revenue",
        memo: "VAT included in revenue",
        lines: [line(A.ar, receivable, 0), line(A.sales, 0, receivable)],
        consequence: "It balances, but profit includes VAT that belongs to the FTA and no output VAT liability is recorded. Split the credit.",
      },
    ],
  });

  steps.push({
    id: "collection",
    date: `${year}-12-20`,
    title: "Customers pay",
    story: "Every invoice in this classroom year is collected before 31 December.",
    why: "Collection turns a receivable into cash. It is not a second sale.",
    correct: {
      id: "correct",
      label: "Debit bank account, credit accounts receivable",
      memo: "Customers paid",
      lines: [line(A.bank, receivable, 0), line(A.ar, 0, receivable)],
      consequence: "Cash rises. Receivables fall. Profit does not change.",
    },
    mistakes: [
      {
        id: "second-sale",
        label: "Credit revenue again when the cash arrives",
        memo: "Cash sale recorded twice",
        lines: [line(A.bank, receivable, 0), line(A.sales, 0, receivable)],
        consequence: "Revenue is doubled and the receivable is still open. Reverse the extra revenue and credit accounts receivable.",
      },
    ],
  });

  if (deposit) {
    const net = deposit.netFils / 100;
    const vat = deposit.vatFils / 100;
    const gross = deposit.grossFils / 100;
    steps.push({
      id: "deposit",
      date: `${year}-12-15`,
      title: "Non-refundable advance for work not yet delivered",
      story: `A customer pays AED ${gross.toLocaleString("en-US")} including 5% VAT as a non-refundable advance. The work is delivered next year, so the net amount is not this year's revenue. Because it is payment for a taxable supply, the classroom records output VAT now.`,
      why: "Cash received is not automatically profit. Unearned consideration is a liability. VAT on an advance often becomes due when the payment is received. A refundable security deposit can be different.",
      correct: {
        id: "correct",
        label: "Credit contract liabilities for the net amount and output VAT for the tax",
        memo: "Customer advance",
        lines: [line(A.bank, gross, 0), line(A.contract, 0, net), line(A.outputVat, 0, vat)],
        consequence: "Cash and liabilities rise. This year's profit does not include the advance.",
      },
      mistakes: [
        {
          id: "as-revenue",
          label: "Take the whole receipt to revenue",
          memo: "Advance taken to revenue",
          lines: [line(A.bank, gross, 0), line(A.sales, 0, gross)],
          consequence: "Profit and revenue include VAT and work you have not done. Reverse it. Credit contract liabilities and output VAT.",
        },
      ],
    });
  }

  if (profile.shareholderLoanAed > 0) {
    steps.push({
      id: "loan",
      date: `${year}-06-01`,
      title: "Shareholder loan",
      story: `A shareholder lends the company AED ${profile.shareholderLoanAed.toLocaleString("en-US")}. It must be repaid. It is not a gift and it is not capital unless the shares are actually issued.`,
      why: "A loan is a liability. Calling it revenue or capital hides the debt.",
      correct: {
        id: "correct",
        label: "Debit bank account, credit shareholder loan",
        memo: "Shareholder loan received",
        lines: [line(A.bank, profile.shareholderLoanAed, 0), line(A.loan, 0, profile.shareholderLoanAed)],
        consequence: "Cash and liabilities rise. Equity and profit do not.",
      },
      mistakes: [
        {
          id: "as-capital",
          label: "Credit share capital",
          memo: "Loan booked as capital",
          lines: [line(A.bank, profile.shareholderLoanAed, 0), line(A.capital, 0, profile.shareholderLoanAed)],
          consequence: "It balances, but the company looks debt-free. Reverse the capital credit and credit the shareholder loan.",
        },
      ],
    });
  }

  if (profile.fxLossAed > 0) {
    steps.push({
      id: "fx",
      date: `${year}-10-12`,
      title: "A foreign-currency difference",
      story: `The company settles a US dollar payment and the dirhams that leave the bank account are AED ${profile.fxLossAed.toLocaleString("en-US")} more than the dirham amount recorded earlier. The rate is the bank's rate on the day. This is an illustration, not a Central Bank fixing.`,
      why: "The extra dirhams are an exchange loss, an expense. They are not a purchase.",
      correct: {
        id: "correct",
        label: "Debit foreign-exchange loss, credit bank account",
        memo: "Exchange loss on settlement",
        lines: [line(A.fx, profile.fxLossAed, 0), line(A.bank, 0, profile.fxLossAed)],
        consequence: "Profit falls. Cash falls.",
      },
      mistakes: [
        {
          id: "ignore",
          label: "Add it to inventory without a record of the loss",
          memo: "Exchange difference added to stock",
          lines: [line(A.inventory, profile.fxLossAed, 0), line(A.bank, 0, profile.fxLossAed)],
          consequence: "Cash is right, but the loss is hidden in stock. If the goods are already sold, the loss belongs in profit now.",
        },
      ],
    });
  }

  if (profile.bankChargesAed > 0) {
    steps.push({
      id: "bank-charges",
      date: `${year}-12-30`,
      title: "Bank charges found on the statement",
      story: `The bank statement is AED ${profile.bankChargesAed.toLocaleString("en-US")} lower than the books because of charges that were never entered. There is no VAT on these charges in this example.`,
      why: "A reconciliation item is a real transaction the books are missing. You post it. You do not force the statement to match by editing the opening balance.",
      correct: {
        id: "correct",
        label: "Debit bank charges, credit bank account",
        memo: "Bank charges",
        lines: [line(A.bankCharges, profile.bankChargesAed, 0), line(A.bank, 0, profile.bankChargesAed)],
        consequence: "The cash book now agrees with the statement. Profit falls by the charges.",
      },
      mistakes: [
        {
          id: "plug-capital",
          label: "Reduce share capital to force the cash balance",
          memo: "Difference taken to capital",
          lines: [line(A.capital, profile.bankChargesAed, 0), line(A.bank, 0, profile.bankChargesAed)],
          consequence: "Cash now matches, but the cost never hits profit and capital is wrong. Reverse it and debit bank charges.",
        },
      ],
    });
  }

  const outputBeforeSettlement =
    salesVatAed + (deposit ? deposit.vatFils / 100 : 0);
  const inputBeforeSettlement =
    formation.vat +
    rent.vat +
    equipment.vat +
    (profile.inventoryPurchasesLocalAed > 0 ? local.vat : 0) +
    (profile.importCifAed > 0 ? importVat : 0) +
    (profile.serviceCostsIncludeVat ? services.vat : 0);
  const payable = Math.round((outputBeforeSettlement - inputBeforeSettlement) * 100) / 100;

  steps.push({
    id: "vat-settlement",
    date: `${year}-12-31`,
    title: "Settle the VAT control accounts",
    story: `Output VAT recorded is AED ${outputBeforeSettlement.toLocaleString("en-US")}. Recoverable input VAT recorded is AED ${inputBeforeSettlement.toLocaleString("en-US")}. Net ${payable >= 0 ? "payable" : "refundable"} is AED ${Math.abs(payable).toLocaleString("en-US")}. This posts the ledger. It does not file an EmaraTax return.`,
    why: "The return pays the difference. Clearing only the output VAT would overpay and leave input VAT stranded.",
    correct: {
      id: "correct",
      label: payable >= 0 ? "Clear both VAT accounts and pay the net amount" : "Clear both VAT accounts and leave the net refund as cash still to come",
      memo: "VAT control accounts cleared",
      lines:
        payable >= 0
          ? [line(A.outputVat, outputBeforeSettlement, 0), line(A.inputVat, 0, inputBeforeSettlement), line(A.bank, 0, payable)]
          : [line(A.outputVat, outputBeforeSettlement, 0), line(A.inputVat, 0, inputBeforeSettlement), line(A.bank, Math.abs(payable), 0)],
      consequence:
        payable >= 0
          ? "Both VAT accounts return to zero and cash pays the FTA the net amount. In real life the payment follows the return deadline, not automatically on 31 December."
          : "The classroom assumes the refund is received. In real life a refund is a request to the FTA, not an automatic receipt.",
    },
    mistakes: [
      {
        id: "pay-gross",
        label: "Pay the output VAT and forget the input VAT",
        memo: "Output VAT paid without recovery",
        lines: [line(A.outputVat, outputBeforeSettlement, 0), line(A.bank, 0, outputBeforeSettlement)],
        consequence: "Output VAT is cleared, but input VAT is still an asset and the bank account has paid too much. Post the missing recovery: debit the bank account or reduce the payment, credit input VAT, for the recoverable amount.",
      },
    ],
  });

  for (const step of steps) {
    assertBalanced(choiceToEntry(step.correct, step.id, step.date), CHART);
    for (const mistake of step.mistakes) {
      if (mistake.unbalanced) continue;
      assertBalanced(choiceToEntry(mistake, `${step.id}-${mistake.id}`, step.date), CHART);
    }
  }

  return steps;
}

export function correctEntries(profile: CompanyProfile): JournalEntry[] {
  return buildYear(profile).map((step) => choiceToEntry(step.correct, step.id, step.date));
}
