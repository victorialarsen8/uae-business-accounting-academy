"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { askTutor, type TutorTurn } from "@/components/tutor/ask";
import { tutorPageContext } from "@/lib/tutor/page-context";

export function Tutor() {
  const pathname = usePathname();
  const page = tutorPageContext(pathname);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  async function ask(explainLikeBeginner: boolean, text = draft) {
    const content = text.trim();
    if (!content || busy) return;
    const history = [...turns, { role: "user" as const, content }];
    setTurns(history);
    setDraft("");
    setBusy(true);
    try {
      const result = await askTutor({
        messages: history.map(({ role, content: line }) => ({ role, content: line })),
        explainLikeBeginner,
        page: { title: page.title, excerpt: page.excerpt },
      });
      if (typeof result.remaining === "number") setRemaining(result.remaining);
      setTurns([...history, { role: "assistant", content: result.answer, links: result.links }]);
    } catch {
      setTurns([...history, { role: "assistant", content: "The course library is the place to look. Open Learn Accounting and search for one word from your question." }]);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">The Financial Founder</p>
      <h1 className="font-display text-5xl">AI Accounting Tutor</h1>
      <p className="text-sm leading-7 text-muted">When Workers AI is configured, answers are grounded in the lessons and the fact cards. Otherwise the tutor searches the course and still answers. Signed-in learners get a larger daily allowance. Nothing here is filed with the FTA.</p>
      <div className="space-y-3">
        {turns.map((turn, index) => (
          <div key={`${turn.role}-${index}`} className="panel p-4">
            <p className="text-xs tracking-wide text-gold uppercase">{turn.role === "user" ? "You" : "Tutor"}</p>
            <p className="mt-2 whitespace-pre-wrap leading-7">{turn.content}</p>
            {turn.links?.length ? (
              <ul className="mt-3 space-y-1 text-sm">
                {turn.links.slice(0, 4).map((link) => (
                  <li key={link.href + link.title}><Link className="text-gold" href={link.href}>{link.title}</Link></li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
      <textarea value={draft} onChange={(event) => setDraft(event.target.value)} className="min-h-28 w-full rounded-2xl border border-line bg-paper p-3" placeholder="Ask about a debit, a VAT invoice, a tax group, or a euro sale" />
      {typeof remaining === "number" ? <p className="text-xs text-muted">{remaining} question{remaining === 1 ? "" : "s"} left today</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => void ask(false)}>Ask</button>
        <button type="button" disabled={busy} className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-40" onClick={() => void ask(true, draft || "Please explain the last answer more simply.")}>Explain Like I&apos;m a Beginner</button>
      </div>
    </div>
  );
}
