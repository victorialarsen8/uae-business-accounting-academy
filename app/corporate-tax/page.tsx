import Link from "next/link";
import { FactList } from "@/components/content/Blocks";
import { facts, lessonsInModule } from "@/lib/content/index";

export default function CorporateTaxPage() {
  const ctFacts = facts.filter((fact) => fact.id.startsWith("ct-"));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Federal tax on profit</p>
      <h1 className="font-display text-5xl">Corporate Tax Academy</h1>
      <p className="leading-7">0% on taxable income up to AED 375,000, then 9%. Small Business Relief and Qualifying Free Zone Person status are elections and tests, not slogans. Dubai mainland and Ras Al Khaimah mainland use the ordinary rates. A RAKEZ company does not get 0% automatically.</p>
      <Link className="inline-block rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" href="/calculators">Open the estimator</Link>
      <ul className="space-y-2">
        {lessonsInModule("m08").map((lesson) => (
          <li key={lesson.id}><Link className="underline" href={`/learn/m08/${lesson.id}`}>{lesson.title}</Link></li>
        ))}
      </ul>
      <FactList facts={ctFacts} />
    </div>
  );
}
