import Link from "next/link";

/** Shown beside the first worked example of recoverable input VAT. */
export function VatRecoveryNote() {
  return (
    <details className="mt-4 rounded-2xl border border-line bg-bg px-4 py-3" open>
      <summary className="cursor-pointer text-sm font-medium text-gold">Why can the company get the VAT back?</summary>
      <div className="mt-2 space-y-2 text-sm leading-6">
        <p>A VAT-registered business collects output VAT on behalf of the Federal Tax Authority. It charges 5% on its taxable supplies, and it may deduct the input VAT it paid on costs used to make those supplies. It pays the FTA the difference.</p>
        <p>Classroom illustration, using the 5% rate on the fact card. Sales of AED 50,000 carry AED 2,500 of output VAT. Office rent of AED 18,000 carries AED 900 of input VAT. Net VAT due is AED 1,600. The AED 900 is not extra rent.</p>
        <p>Recovery needs three things together: the business is VAT-registered, it holds a valid tax invoice, and it uses the cost for taxable supplies. An unregistered business cannot recover the VAT. It is part of the cost.</p>
        <p>Input VAT that belongs only to exempt supplies is not recoverable. Residential rent is a common example. The landlord charges no VAT, and the VAT on the landlord&apos;s own costs of that exempt activity stays in the cost.</p>
        <p>
          <Link className="text-gold" href="/dictionary#Input%20VAT">Input VAT</Link>
          {" "}and{" "}
          <Link className="text-gold" href="/dictionary#Output%20VAT">Output VAT</Link>
          {" "}in the glossary. See FTA guidance on the tax invoice and on exempt supplies. This note is teaching, not a filing.
        </p>
      </div>
    </details>
  );
}
