import { buildYear, getCompany } from "@/lib/simulator/year";

export interface CashPoint {
  date: string;
  title: string;
  balanceAed: number;
}

export function cashPath(companyId: string): CashPoint[] {
  const company = getCompany(companyId);
  if (!company) return [];
  let balance = 0;
  const points: CashPoint[] = [];
  for (const step of buildYear(company)) {
    for (const line of step.correct.lines) {
      if (line.accountId !== "1000") continue;
      balance += line.debitAed - line.creditAed;
    }
    points.push({ date: step.date, title: step.title, balanceAed: Math.round(balance) });
  }
  return points;
}
