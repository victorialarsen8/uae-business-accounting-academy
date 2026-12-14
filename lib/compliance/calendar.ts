import { RATES } from "@/lib/money";

function parseIso(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatIso(date: Date): string {
  const year = date.getUTCFullYear();
  const month = `${date.getUTCMonth() + 1}`.padStart(2, "0");
  const day = `${date.getUTCDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(iso: string, days: number): string {
  const date = parseIso(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return formatIso(date);
}

export function addMonths(iso: string, months: number): string {
  const date = parseIso(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return formatIso(date);
}

export function vatDueDate(periodEndIso: string): string {
  return addDays(periodEndIso, RATES.vatReturnDueDays);
}

export function corporateTaxDueDate(periodEndIso: string): string {
  return addMonths(periodEndIso, RATES.ctFilingMonths);
}

export interface CalendarItem {
  id: string;
  title: string;
  date: string;
  kind: "vat" | "corporate-tax" | "records";
  detail: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function endOfMonth(year: number, monthIndex: number): string {
  const date = new Date(Date.UTC(year, monthIndex + 1, 0));
  return formatIso(date);
}

/** Quarterly stagger: 0 = Jan/Apr/Jul/Oct period ends, 1 = Feb/May/Aug/Nov, 2 = Mar/Jun/Sep/Dec. */
export function complianceCalendar(year: number, stagger: 0 | 1 | 2, financialYearEnd: string): CalendarItem[] {
  const items: CalendarItem[] = [];
  for (let index = 0; index < 4; index += 1) {
    const monthIndex = stagger + index * 3;
    const endYear = year + Math.floor(monthIndex / 12);
    const endMonth = monthIndex % 12;
    const periodEnd = endOfMonth(endYear, endMonth);
    const due = vatDueDate(periodEnd);
    items.push({
      id: `vat-${periodEnd}`,
      title: `VAT return and payment`,
      date: due,
      kind: "vat",
      detail: `For a three-month tax period ending ${periodEnd}, the return and payment are due on the 28th day following that end (${due}), unless the FTA has directed another date. Your assigned stagger may differ.`,
    });
  }
  const ctDue = corporateTaxDueDate(financialYearEnd);
  items.push({
    id: `ct-${financialYearEnd}`,
    title: "Corporate tax return and payment",
    date: ctDue,
    kind: "corporate-tax",
    detail: `For a tax period ending ${financialYearEnd}, the return and any corporate tax are due nine months from the end of the period (${ctDue}), unless the FTA directs another date. Small Business Relief does not remove the filing obligation.`,
  });
  items.push({
    id: `records-${year}`,
    title: "Record-keeping reminder",
    date: `${year}-12-31`,
    kind: "records",
    detail:
      "Taxable persons generally keep accounting records for five years after the tax period. Real-estate records are stated as 15 years in the VAT Executive Regulation and as 7 years in the Tax Procedures Executive Regulation. Keep the longer period until you confirm which rule applies to the document.",
  });
  items.sort((a, b) => a.date.localeCompare(b.date));
  return items;
}

export function monthName(index: number): string {
  return MONTHS[index] ?? "";
}
