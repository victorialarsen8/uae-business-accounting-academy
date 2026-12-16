"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/scroll";
import { askTutor, type TutorTurn } from "@/components/tutor/ask";
import { tutorPageContext } from "@/lib/tutor/page-context";
import { simplerPrompt } from "@/lib/tutor/simpler";

export function Tutor() {
  const pathname = usePathname();
  const page = tutorPageContext(pathname);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<"ask" | "simpler" | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = threadRef.current;
    if (!node) return;
    node.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "end" });
  }, [turns, busy]);

  async function ask(explainLikeBeginner: boolean, text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const history = [...turns, { role: "user" as const, content }];
    setTurns(history);
    setDraft("");
    setBusy(true);
    setPending(explainLikeBeginner ? "simpler" : "ask");
    try {
      const result = await askTutor({
        messages: history.map(({ role, content: line }) => ({ role, content: line })),
        explainLikeBeginner,
        page: { title: page.title, excerpt: page.excerpt },
      });
      if (typeof result.remaining === "number") setRemaining(result.remaining);
      setTurns([...history, { role: "assistant", content: result.answer, links: result.links }]);
    } catch {
      setTurns([...history, { role: "assistant", content: "The tutor could not be reached. Try again, or open Lessons and search for one word from your question." }]);
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  function explainSimply() {
    const lastAnswer = [...turns].reverse().find((turn) => turn.role === "assistant")?.content ?? "";
    const request = simplerPrompt({ draft, lastAnswer, pageTitle: page.title, pageExcerpt: page.excerpt });
    void ask(true, request.text);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">The Financial Founder</p>
      <h1 className="font-display text-5xl">AI Accounting Tutor</h1>
      <p className="text-sm leading-7 text-muted">When Workers AI is configured, answers are grounded in the lessons and the fact cards. Otherwise the tutor searches the course and still answers. Signed-in learners get a larger daily allowance. Nothing here is filed with the FTA.</p>
      <div ref={threadRef} className="space-y-3">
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
        {busy ? <p className="text-sm text-muted" role="status">{pending === "simpler" ? "Writing a simpler explanation…" : "Writing…"}</p> : null}
      </div>
      <textarea value={draft} onChange={(event) => setDraft(event.target.value)} className="min-h-28 w-full rounded-2xl border border-line bg-paper p-3" placeholder="Ask about a debit, a VAT invoice, a tax group, or a euro sale" />
      {typeof remaining === "number" ? <p className="text-xs text-muted">{remaining} question{remaining === 1 ? "" : "s"} left today</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || !draft.trim()} title={draft.trim() ? "Send this question" : "Type a question first"} className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => void ask(false, draft)}>{pending === "ask" ? "Asking…" : "Ask"}</button>
        <button type="button" disabled={busy} aria-busy={pending === "simpler"} title={draft.trim() ? "Rewrite the text in the box in simpler words." : "Rewrite the last answer, or this lesson, in simpler words."} className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-40" onClick={explainSimply}>{pending === "simpler" ? "Simplifying…" : "Explain it more simply"}</button>
      </div>
    </div>
  );
}
