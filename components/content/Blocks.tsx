import type { LessonVisual, RegulatoryFact } from "@/lib/content/types";
import { formatAed } from "@/lib/money";

export function FactList({ facts }: { facts: RegulatoryFact[] }) {
  if (facts.length === 0) return null;
  return (
    <div className="space-y-3">
      {facts.map((fact) => (
        <article key={fact.id} className="panel p-4">
          <div className="flex flex-wrap items-center gap-2 text-[0.68rem] tracking-wide uppercase">
            <span className="rounded-full border border-line px-2 py-0.5">{fact.scope}</span>
            <Status status={fact.status} />
          </div>
          <h3 className="mt-2 font-medium">{fact.title}</h3>
          <p className="mt-1 text-sm leading-6">{fact.statement}</p>
          <p className="mt-2 text-xs leading-5 text-muted">
            {fact.legalBasis}. Effective {fact.effectiveDate}. Last verified {fact.lastVerified}. {fact.sourceName}.
          </p>
          <a className="mt-1 inline-block text-sm text-gold underline" href={fact.sourceUrl} target="_blank" rel="noreferrer">
            Official source
          </a>
        </article>
      ))}
    </div>
  );
}

function Status({ status }: { status: RegulatoryFact["status"] }) {
  const label = status === "verified" ? "Verified" : status === "sources-differ" ? "Sources differ — read both" : "To be verified";
  const color = status === "verified" ? "text-good" : "text-bad";
  return <span className={color}>{label}</span>;
}

export function VisualBlock({ visual }: { visual: LessonVisual }) {
  return (
    <figure className="panel p-4">
      <figcaption>
        <p className="font-display text-2xl">{visual.title}</p>
        <p className="mt-1 text-sm text-muted">{visual.caption}</p>
      </figcaption>
      {visual.type === "table" ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>{visual.headers.map((header) => <th key={header} className="border-b border-line py-2 pr-3 font-medium">{header}</th>)}</tr>
            </thead>
            <tbody>
              {visual.rows.map((row) => (
                <tr key={row.join("|")}>
                  {row.map((cell, index) => <td key={`${cell}-${index}`} className="border-b border-line py-2 pr-3">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {visual.type === "flow" ? (
        <ol className="mt-3 space-y-2">
          {visual.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm">
              <span className="text-gold">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {visual.type === "equation" ? (
        <p className="font-display mt-4 text-center text-3xl">{visual.left} = {visual.right}</p>
      ) : null}
      {visual.type === "bars" ? <Bars bars={visual.bars} /> : null}
    </figure>
  );
}

function Bars({ bars }: { bars: { label: string; value: number }[] }) {
  const max = Math.max(...bars.map((bar) => bar.value), 1);
  return (
    <div className="mt-4 space-y-2">
      {bars.map((bar) => (
        <div key={bar.label}>
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>{bar.label}</span>
            <span>{bar.value}</span>
          </div>
          <div className="h-2 rounded-full bg-bg">
            <div className="h-2 rounded-full bg-[#6e1d2b]" style={{ width: `${(bar.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Money({ fils }: { fils: number }) {
  return <span>{formatAed(fils)}</span>;
}
