export type AccountType = "asset" | "liability" | "equity" | "income" | "expense";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Credit-balance asset, such as accumulated depreciation. */
  contra?: boolean;
  cash?: boolean;
}

export interface JournalLine {
  accountId: string;
  debitFils: number;
  creditFils: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  memo: string;
  lines: JournalLine[];
}

export type LedgerErrorCode = "unbalanced" | "invalid-line" | "unknown-account" | "empty";

export class LedgerError extends Error {
  readonly code: LedgerErrorCode;

  constructor(code: LedgerErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "LedgerError";
  }
}

export function assertBalanced(entry: JournalEntry, accounts: Account[]): void {
  if (entry.lines.length === 0) {
    throw new LedgerError("empty", "An entry needs at least one line.");
  }

  const known = new Set(accounts.map((account) => account.id));
  let debit = 0;
  let credit = 0;

  for (const line of entry.lines) {
    if (!known.has(line.accountId)) {
      throw new LedgerError("unknown-account", `Unknown account ${line.accountId}.`);
    }
    if (!Number.isInteger(line.debitFils) || !Number.isInteger(line.creditFils)) {
      throw new LedgerError("invalid-line", "Ledger amounts must be whole fils (no fractions of a fil).");
    }
    if (line.debitFils < 0 || line.creditFils < 0) {
      throw new LedgerError("invalid-line", "Debits and credits cannot be negative.");
    }
    if (line.debitFils > 0 && line.creditFils > 0) {
      throw new LedgerError("invalid-line", "A single line cannot carry both a debit and a credit.");
    }
    if (line.debitFils === 0 && line.creditFils === 0) {
      throw new LedgerError("invalid-line", "Each line needs a debit or a credit.");
    }
    debit += line.debitFils;
    credit += line.creditFils;
  }

  if (debit === 0) {
    throw new LedgerError("empty", "The entry does not move any money.");
  }
  if (debit !== credit) {
    throw new LedgerError(
      "unbalanced",
      `Debits (${debit} fils) must equal credits (${credit} fils). Difference: ${debit - credit} fils.`,
    );
  }
}

export interface TrialBalanceRow {
  account: Account;
  debitFils: number;
  creditFils: number;
}

export interface TrialBalance {
  rows: TrialBalanceRow[];
  totalDebitFils: number;
  totalCreditFils: number;
  balanced: boolean;
}

export function trialBalance(entries: JournalEntry[], accounts: Account[]): TrialBalance {
  for (const entry of entries) assertBalanced(entry, accounts);
  const totals = new Map<string, { debit: number; credit: number }>();

  for (const entry of entries) {
    for (const line of entry.lines) {
      const current = totals.get(line.accountId) ?? { debit: 0, credit: 0 };
      current.debit += line.debitFils;
      current.credit += line.creditFils;
      totals.set(line.accountId, current);
    }
  }

  const rows: TrialBalanceRow[] = [];
  for (const account of accounts) {
    const total = totals.get(account.id);
    if (!total) continue;
    const net = total.debit - total.credit;
    if (net === 0) continue;
    rows.push({
      account,
      debitFils: net > 0 ? net : 0,
      creditFils: net < 0 ? -net : 0,
    });
  }

  const totalDebitFils = rows.reduce((sum, row) => sum + row.debitFils, 0);
  const totalCreditFils = rows.reduce((sum, row) => sum + row.creditFils, 0);
  return {
    rows,
    totalDebitFils,
    totalCreditFils,
    balanced: totalDebitFils === totalCreditFils,
  };
}

export interface StatementLine {
  accountId: string;
  name: string;
  fils: number;
}

export interface ProfitAndLoss {
  income: StatementLine[];
  expenses: StatementLine[];
  totalIncomeFils: number;
  totalExpenseFils: number;
  netIncomeFils: number;
}

function netByAccount(entries: JournalEntry[]): Map<string, { debit: number; credit: number }> {
  const totals = new Map<string, { debit: number; credit: number }>();
  for (const entry of entries) {
    for (const line of entry.lines) {
      const current = totals.get(line.accountId) ?? { debit: 0, credit: 0 };
      current.debit += line.debitFils;
      current.credit += line.creditFils;
      totals.set(line.accountId, current);
    }
  }
  return totals;
}

export function profitAndLoss(entries: JournalEntry[], accounts: Account[]): ProfitAndLoss {
  for (const entry of entries) assertBalanced(entry, accounts);
  const totals = netByAccount(entries);
  const income: StatementLine[] = [];
  const expenses: StatementLine[] = [];

  for (const account of accounts) {
    const total = totals.get(account.id);
    if (!total) continue;
    if (account.type === "income") {
      const fils = total.credit - total.debit;
      if (fils !== 0) income.push({ accountId: account.id, name: account.name, fils });
    }
    if (account.type === "expense") {
      const fils = total.debit - total.credit;
      if (fils !== 0) expenses.push({ accountId: account.id, name: account.name, fils });
    }
  }

  const totalIncomeFils = income.reduce((sum, line) => sum + line.fils, 0);
  const totalExpenseFils = expenses.reduce((sum, line) => sum + line.fils, 0);
  return {
    income,
    expenses,
    totalIncomeFils,
    totalExpenseFils,
    netIncomeFils: totalIncomeFils - totalExpenseFils,
  };
}

export interface BalanceSheet {
  assets: StatementLine[];
  liabilities: StatementLine[];
  equity: StatementLine[];
  totalAssetsFils: number;
  totalLiabilitiesFils: number;
  totalEquityFils: number;
  netIncomeFils: number;
  equityIncludingEarningsFils: number;
  balanced: boolean;
  imbalanceFils: number;
}

export function balanceSheet(entries: JournalEntry[], accounts: Account[]): BalanceSheet {
  for (const entry of entries) assertBalanced(entry, accounts);
  const totals = netByAccount(entries);
  const pnl = profitAndLoss(entries, accounts);
  const assets: StatementLine[] = [];
  const liabilities: StatementLine[] = [];
  const equity: StatementLine[] = [];

  for (const account of accounts) {
    const total = totals.get(account.id);
    if (!total) continue;
    if (account.type === "asset") {
      const fils = total.debit - total.credit;
      if (fils !== 0) assets.push({ accountId: account.id, name: account.name, fils });
    }
    if (account.type === "liability") {
      const fils = total.credit - total.debit;
      if (fils !== 0) liabilities.push({ accountId: account.id, name: account.name, fils });
    }
    if (account.type === "equity") {
      const fils = total.credit - total.debit;
      if (fils !== 0) equity.push({ accountId: account.id, name: account.name, fils });
    }
  }

  const totalAssetsFils = assets.reduce((sum, line) => sum + line.fils, 0);
  const totalLiabilitiesFils = liabilities.reduce((sum, line) => sum + line.fils, 0);
  const totalEquityFils = equity.reduce((sum, line) => sum + line.fils, 0);
  const equityIncludingEarningsFils = totalEquityFils + pnl.netIncomeFils;
  const imbalanceFils = totalAssetsFils - (totalLiabilitiesFils + equityIncludingEarningsFils);

  return {
    assets,
    liabilities,
    equity,
    totalAssetsFils,
    totalLiabilitiesFils,
    totalEquityFils,
    netIncomeFils: pnl.netIncomeFils,
    equityIncludingEarningsFils,
    balanced: imbalanceFils === 0,
    imbalanceFils,
  };
}

export type CashBucket = "operating" | "investing" | "financing";

export interface CashFlow {
  inflowFils: number;
  outflowFils: number;
  netFils: number;
  buckets: Record<CashBucket, number>;
  closingCashFils: number;
  tiesToCash: boolean;
}

function cashBucket(account: Account): CashBucket {
  if (account.id === "1500" || account.id === "1510" || account.id === "1600") return "investing";
  if (account.type === "equity" || account.id === "2400") return "financing";
  return "operating";
}

/**
 * Teaching cash flow. Each entry that touches cash is classified by its largest
 * non-cash line. The buckets are defined to add back to the movement in cash.
 * This is a classroom direct method, not a full IAS 7 statement.
 */
export function cashFlow(entries: JournalEntry[], accounts: Account[]): CashFlow {
  for (const entry of entries) assertBalanced(entry, accounts);
  const byId = new Map(accounts.map((account) => [account.id, account]));
  const cashIds = new Set(accounts.filter((account) => account.cash).map((account) => account.id));
  const buckets: Record<CashBucket, number> = { operating: 0, investing: 0, financing: 0 };
  let inflowFils = 0;
  let outflowFils = 0;

  for (const entry of entries) {
    let cashDelta = 0;
    for (const line of entry.lines) {
      if (cashIds.has(line.accountId)) cashDelta += line.debitFils - line.creditFils;
    }
    if (cashDelta === 0) continue;
    if (cashDelta > 0) inflowFils += cashDelta;
    else outflowFils += -cashDelta;

    let primary: Account | undefined;
    let primarySize = -1;
    for (const line of entry.lines) {
      if (cashIds.has(line.accountId)) continue;
      const size = line.debitFils + line.creditFils;
      if (size > primarySize) {
        primarySize = size;
        primary = byId.get(line.accountId);
      }
    }
    buckets[primary ? cashBucket(primary) : "operating"] += cashDelta;
  }

  let closingCashFils = 0;
  const totals = netByAccount(entries);
  for (const id of cashIds) {
    const total = totals.get(id);
    if (total) closingCashFils += total.debit - total.credit;
  }

  const netFils = inflowFils - outflowFils;
  const bucketSum = buckets.operating + buckets.investing + buckets.financing;
  return {
    inflowFils,
    outflowFils,
    netFils,
    buckets,
    closingCashFils,
    tiesToCash: netFils === closingCashFils && bucketSum === netFils,
  };
}

export function reversal(entry: JournalEntry, id: string, memo: string): JournalEntry {
  return {
    id,
    date: entry.date,
    memo,
    lines: entry.lines.map((line) => ({
      accountId: line.accountId,
      debitFils: line.creditFils,
      creditFils: line.debitFils,
    })),
  };
}
