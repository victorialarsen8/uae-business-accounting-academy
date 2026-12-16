"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { guideById } from "@/lib/characters";
import { tutorPageContext } from "@/lib/tutor/page-context";
import { Guide } from "@/components/guide/Guide";
import { askTutor, type TutorTurn } from "@/components/tutor/ask";
import { simplerPrompt } from "@/lib/tutor/simpler";
import { prefersReducedMotion } from "@/lib/scroll";

export function ChatBubble() {
  const pathname = usePathname();
  const page = tutorPageContext(pathname);
  const { data } = useAcademy();
  const guide = guideById(data.guideId);
  const [open, setOpen] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<"ask" | "simpler" | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open || minimised) return;
    fieldRef.current?.focus();
    void fetch("/api/tutor").then((response) => response.json()).then((payload: { remaining?: number }) => {
      if (typeof payload.remaining === "number") setRemaining(payload.remaining);
    }).catch(() => undefined);
  }, [open, minimised]);

  useEffect(() => {
    const node = threadRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [turns, busy, open, minimised]);

  async function send(text: string, explainLikeBeginner = false) {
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
    void send(request.text, true);
  }

  const simplerTitle = busy
    ? (pending === "simpler" ? "Writing a simpler explanation." : "The tutor is still writing.")
    : remaining === 0
      ? "Today's tutor questions are used. This answer will come from the lessons."
      : draft.trim()
        ? "Rewrite the text in the box in simpler words, with a tiny AED example."
        : turns.some((turn) => turn.role === "assistant")
          ? "Rewrite the last answer in simpler words, with a tiny AED example."
          : "Rewrite this lesson in simpler words, with a tiny AED example.";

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

  if (!open || minimised) {
    return (
      <button
        type="button"
        aria-label={`Open chat with ${guide.name}`}
        aria-expanded={false}
        className="chat-float chat-launcher fixed right-4 z-50 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#6e1d2b] text-[#fbf7f0] shadow-lg"
        onClick={() => { setOpen(true); setMinimised(false); }}
      >
        <Guide pose="teach" size="avatar" />
      </button>
    );
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={`Ask ${guide.name}`}
      aria-modal="true"
      onKeyDown={onKeyDown}
      className="chat-float chat-panel fixed inset-x-0 z-50 flex max-h-[70vh] flex-col rounded-t-3xl border border-line bg-paper shadow-2xl md:inset-x-auto md:right-4 md:w-96 md:rounded-3xl"
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Guide pose="teach" size="avatar" />
        <p className="min-w-0 flex-1 truncate text-sm"><span className="block text-[0.65rem] tracking-[0.14em] text-gold uppercase">The Financial Founder</span>Ask {guide.name}</p>
        <button type="button" className="text-sm text-muted" onClick={() => setMinimised(true)}>Minimise</button>
        <button type="button" className="text-sm" aria-label="Close tutor chat" onClick={() => { setOpen(false); setMinimised(false); }}>Close</button>
      </div>
      <div ref={threadRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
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
        {busy ? <p className="text-sm text-muted" role="status">{pending === "simpler" ? "Writing a simpler explanation…" : "Writing…"}</p> : null}
      </div>
      <div className="border-t border-line p-3">
        {typeof remaining === "number" ? <p className="mb-2 text-xs text-muted">{remaining} question{remaining === 1 ? "" : "s"} left today</p> : null}
        <textarea ref={fieldRef} value={draft} onChange={(event) => setDraft(event.target.value)} className="min-h-16 w-full rounded-xl border border-line bg-bg p-2 text-sm" placeholder="Ask in your own words" />
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={busy || !draft.trim()} title={draft.trim() ? "Send this question" : "Type a question first"} className="rounded-full bg-[#6e1d2b] px-3 py-1 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => void send(draft)}>Ask</button>
          <button type="button" disabled={busy} aria-busy={pending === "simpler"} title={simplerTitle} className="rounded-full border border-line px-3 py-1 text-sm disabled:opacity-40" onClick={explainSimply}>{pending === "simpler" ? "Simplifying…" : "Explain it more simply"}</button>
          {remaining === 0 ? <p className="w-full text-xs text-muted">Today&apos;s tutor questions are used. A simpler explanation will come from the lessons.</p> : null}
        </div>
      </div>
    </div>
  );
}
