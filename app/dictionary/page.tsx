"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { terms } from "@/lib/content/index";

export default function DictionaryPage() {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return terms.filter((term) => words.every((word) => `${term.term} ${term.definition}`.toLowerCase().includes(word)));
  }, [query]);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-5xl">Accounting dictionary</h1>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a term" className="mt-4 w-full rounded-xl border border-line bg-paper px-3 py-2" />
      <ul className="mt-6 space-y-4">
        {shown.map((term) => (
          <li key={term.term} id={term.term}>
            <h2 className="font-display text-2xl">{term.term}</h2>
            <p className="mt-1 leading-7">{term.definition}</p>
            <Link className="text-sm text-gold" href={`/learn/${term.moduleId}`}>Related module</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
