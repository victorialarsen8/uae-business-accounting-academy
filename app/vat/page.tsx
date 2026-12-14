import Link from "next/link";
import { FactList } from "@/components/content/Blocks";
import { facts, lessonsInModule } from "@/lib/content/index";

export default function VatPage() {
  const vatFacts = facts.filter((fact) => fact.id.startsWith("vat-") || fact.id.startsWith("penalty-"));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Federal tax · 5%</p>
      <h1 className="font-display text-5xl">UAE VAT Academy</h1>
      <p className="leading-7">VAT is collected by the business and paid to the Federal Tax Authority. A free-zone licence does not turn it off. The lessons below are the course. The practice return never leaves this browser.</p>
      <div className="flex flex-wrap gap-3">
        <Link className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" href="/vat/practice">Open the practice return</Link>
        <Link className="rounded-full border border-line px-4 py-2 text-sm" href="/calculators">VAT calculators</Link>
      </div>
      <section>
        <h2 className="font-display text-3xl">Lessons</h2>
        <ul className="mt-3 space-y-2">
          {[...lessonsInModule("m06"), ...lessonsInModule("m07")].map((lesson) => (
            <li key={lesson.id}><Link className="underline" href={`/learn/${lesson.moduleId}/${lesson.id}`}>{lesson.title}</Link></li>
          ))}
        </ul>
      </section>
      <FactList facts={vatFacts} />
    </div>
  );
}
