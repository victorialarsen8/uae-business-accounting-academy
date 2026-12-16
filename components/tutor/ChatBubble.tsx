"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { tutorPageContext } from "@/lib/tutor/page-context";
import { askTutor, type TutorTurn } from "@/components/tutor/ask";

export function ChatBubble() {
  const pathname = usePathname();
  const page = tutorPageContext(pathname);
  const [open, setOpen] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    fieldRef.current?.focus();
    void fetch("/api/tutor").then((response) => response.json()).then((payload: { remaining?: number }) => {
      if (typeof payload.remaining === "number") setRemaining(payload.remaining);
    }).catch(() => undefined);
  }, [open]);

  async function send(text: string, explainLikeBeginner = false) {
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

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      setOpen(false);
      setMinimised(false);
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll<HTMLElement>("button, textarea, a")].filter((item) => !item.hasAttribute("disabled"));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (pathname === "/") return null;

  if (!open) {
    return (
      <button
        type="button"
        aria-label="Open The Financial Founder chat"
        className="fixed right-4 bottom-28 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#6e1d2b] text-[#fbf7f0] shadow-lg md:bottom-8"
        onClick={() => { setOpen(true); setMinimised(false); }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current stroke-[1.7]">
          <path d="M5 6.5h14v9H8l-3 3z" />
        </svg>
      </button>
    );
  }

  if (minimised) {
    return (
      <button type="button" className="fixed right-4 bottom-28 z-30 rounded-full border border-line bg-paper px-4 py-2 text-sm shadow-lg md:bottom-8" onClick={() => setMinimised(false)}>
        The Financial Founder
      </button>
    );
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="The Financial Founder chat"
      aria-modal="true"
      onKeyDown={onKeyDown}
      className="fixed inset-x-0 bottom-16 z-30 flex max-h-[70vh] flex-col rounded-t-3xl border border-line bg-paper shadow-2xl md:inset-x-auto md:right-4 md:bottom-8 md:w-96 md:rounded-3xl"
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <p className="min-w-0 flex-1 truncate text-sm"><span className="block text-[0.65rem] tracking-[0.14em] text-gold uppercase">The Financial Founder</span>Ask about {page.title}</p>
        <button type="button" className="text-sm text-muted" onClick={() => setMinimised(true)}>Minimise</button>
        <button type="button" className="text-sm" aria-label="Close tutor chat" onClick={() => { setOpen(false); setMinimised(false); }}>Close</button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {turns.length === 0 ? (
          <div className="space-y-2">
            {page.starters.map((starter) => (
              <button key={starter} type="button" className="block w-full rounded-xl border border-line px-3 py-2 text-left text-sm" onClick={() => void send(starter)}>{starter}</button>
            ))}
          </div>
        ) : turns.map((turn, index) => (
          <p key={`${turn.role}-${index}`} className="text-sm leading-6 whitespace-pre-wrap">
            <span className="text-xs tracking-wide text-gold uppercase">{turn.role === "user" ? "You" : "Tutor"}</span>
            <span className="mt-1 block">{turn.content}</span>
          </p>
        ))}
      </div>
      <div className="border-t border-line p-3">
        {typeof remaining === "number" ? <p className="mb-2 text-xs text-muted">{remaining} question{remaining === 1 ? "" : "s"} left today</p> : null}
        <textarea ref={fieldRef} value={draft} onChange={(event) => setDraft(event.target.value)} className="min-h-16 w-full rounded-xl border border-line bg-bg p-2 text-sm" placeholder="Ask in your own words" />
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={busy || !draft.trim()} className="rounded-full bg-[#6e1d2b] px-3 py-1 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => void send(draft)}>Ask</button>
          <button type="button" disabled={busy || turns.length === 0} className="rounded-full border border-line px-3 py-1 text-sm disabled:opacity-40" onClick={() => void send("Please explain your last answer more simply, with one tiny AED example.", true)}>Explain it more simply</button>
        </div>
      </div>
    </div>
  );
}
