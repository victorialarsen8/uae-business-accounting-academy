import { VAT_201_GUIDE, VAT_201_LINES } from "@/lib/vat/filing-note";

/** The only numbered VAT 201 list in the lessons. The glossary repeats the same mapping in prose. */
export function VatReturnFilingNote() {
  return (
    <details className="mt-4 rounded-2xl border border-line bg-bg px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-gold">When you file your VAT return</summary>
      <div className="mt-2 space-y-3 text-sm leading-6">
        <p>
          The lesson uses ordinary names. The official form, VAT 201, numbers those same lines. This table is the numbered list. The glossary entry for VAT 201 says the same thing in a sentence.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left">
            <caption className="sr-only">Plain name of each line and its VAT 201 number</caption>
            <thead>
              <tr className="border-b border-line text-xs tracking-[0.12em] text-muted uppercase">
                <th className="py-2 pr-3 font-medium">What you are reporting</th>
                <th className="py-2 pr-3 font-medium">VAT 201</th>
                <th className="py-2 font-medium">Guide</th>
              </tr>
            </thead>
            <tbody>
              {VAT_201_LINES.map((line) => (
                <tr key={`${line.box}-${line.label}`} className="border-b border-line align-top">
                  <td className="py-2 pr-3">
                    {line.label}
                    {line.detail ? <span className="mt-1 block text-xs leading-5 text-muted">{line.detail}</span> : null}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">Box {line.box}</td>
                  <td className="py-2 whitespace-nowrap">{line.status === "verified" ? "August 2021 guide" : "to be verified"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Checked against the {VAT_201_GUIDE.title} of {VAT_201_GUIDE.dated} on tax.gov.ae. Every line in this table was read in that guide. If the live EmaraTax form has changed, the live form wins.
        </p>
        <p>
          <a className="text-gold" href={VAT_201_GUIDE.url}>FTA VAT Returns User Guide (PDF)</a>
        </p>
      </div>
    </details>
  );
}
