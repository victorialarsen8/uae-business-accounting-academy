"use client";

import Link from "next/link";
import { useState } from "react";

interface Turn {
  role: "user" | "assistant";
  content: string;
  links?: { title: string; href: string }[];
}

export function Tutor() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(explainLikeBeginner: boolean) {
    const content = draft.trim();
    if (!content || busy) return;
    const history = [...turns, { role: "user" as const, content }];
    setTurns(history);
    setDraft("");
    setBusy(true);
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content: text }) => ({ role, content: text })), explainLikeBeginner }),
      });
      const payload = (await response.json()) as { answer?: string; links?: { title: string; href: string }[] };
      const answer = payload.answer?.trim() || "Here is the closest place to start: open Learn Accounting and search for one word from your question.";
      setTurns([...history, { role: "assistant", content: answer, links: payload.links }]);
    } catch {
      setTurns([...history, { role: "assistant", content: "The course library is the place to look. Open Learn Accounting and search for one word from your question." }]);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16">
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
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => void ask(false)}>Ask</button>
        <button type="button" disabled={busy} className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-40" onClick={() => void ask(true)}>Explain Like I&apos;m a Beginner</button>
      </div>
    </div>
  );
}
