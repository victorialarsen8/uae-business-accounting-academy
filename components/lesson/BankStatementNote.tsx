import Link from "next/link";

/** First paragraph that talks about the bank as the company's asset account. */
export function firstBankAccountParagraph(paragraphs: string[]): number {
  return paragraphs.findIndex((paragraph) => /\bbank account\b|\bcredit bank\b|\bdebit the bank\b|\bto the bank\b/i.test(paragraph));
}

export function BankStatementNote() {
  return (
    <details className="rounded-2xl border border-line bg-bg px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-gold">Why does my bank statement say credit?</summary>
      <div className="mt-2 space-y-2 text-sm leading-6">
        <p>The statement is written from the bank&apos;s point of view. Your balance is a liability to the bank, because the bank owes that money to the company. A receipt is therefore a credit on the statement.</p>
        <p>Your own books are the other way round. The company bank account is an asset, so the same receipt is a debit. Money out is a credit in your books and a debit on the statement.</p>
        <p>
          <Link className="text-gold" href="/dictionary#Bank%20(account)">Bank (account)</Link>
          {" "}in the glossary is the asset in your books, not the person who printed the statement.
        </p>
      </div>
    </details>
  );
}
