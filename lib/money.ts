import rates from "@/content/regulatory/rates.json";

export const RATES = rates;

export function aedToFils(aed: number): number {
  if (!Number.isFinite(aed)) {
    throw new Error("Amount must be a finite number of dirhams.");
  }
  return Math.round(aed * 100);
}

export function filsToAed(fils: number): number {
  return fils / 100;
}

export function formatAed(fils: number): string {
  const negative = fils < 0;
  const abs = Math.abs(Math.trunc(fils));
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;
  const body = `${whole.toLocaleString("en-US")}.${frac.toString().padStart(2, "0")}`;
  return `${negative ? "-" : ""}AED ${body}`;
}

export function formatAedNumber(aed: number): string {
  return formatAed(aedToFils(aed));
}

export function formatPercent(rate: number): string {
  const pct = rate * 100;
  const text = Number.isInteger(pct) ? pct.toFixed(0) : pct.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${text}%`;
}
