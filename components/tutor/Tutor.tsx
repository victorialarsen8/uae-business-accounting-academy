"use client";

import { useEffect, useState } from "react";

interface Turn {
  role: "user" | "assistant";
  content: string;
}

export function Tutor() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [beginner, setBeginner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/tutor")
      .then((response) => response.json())
      .then((payload: { configured: boolean }) => setConfigured(payload.configured))
      .catch(() => setConfigured(false));
  }, []);

  async function ask(explainLikeBeginner: boolean) {
    const content = draft.trim();
    if (!content || configured !== true) return;
    const history = [...turns, { role: "user" as const, content }];
    setTurns(history);
    setDraft("");
    setBusy(true);
    setError("");
    const response = await fetch("/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history, explainLikeBeginner }),
    });
    const payload = (await response.json()) as { answer?: string; message?: string };
    setBusy(false);
    if (!response.ok || !payload.answer) {
      setError(payload.message ?? "The tutor did not answer.");
      return;
    }
    setTurns([...history, { role: "assistant", content: payload.answer }]);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="font-display text-5xl">AI Accounting Tutor</h1>
      <p className="text-sm leading-6 text-muted">Answers are AI-generated general guidance. They are not the sourced fact cards in the Compliance Centre, and they are not advice from the FTA.</p>
      {configured === false ? (
        <div className="panel p-5">
          <h2 className="font-display text-3xl">Not configured</h2>
          <p className="mt-2 leading-7">The server has no OPENAI_API_KEY and no XAI_API_KEY. The tutor will not invent an answer. Add one of those variables and restart the server. OPENAI_API_KEY is the primary setting.</p>
        </div>
      ) : null}
      {configured === null ? <p>Checking whether a tutor key is set…</p> : null}
      <div className="space-y-3">
        {turns.map((turn, index) => (
          <div key={`${turn.role}-${index}`} className="panel p-4">
            <p className="text-xs tracking-wide text-gold uppercase">{turn.role === "user" ? "You" : "AI-generated general guidance"}</p>
            <p className="mt-2 whitespace-pre-wrap leading-7">{turn.content}</p>
          </div>
        ))}
      </div>
      {error ? <p className="text-sm text-bad">{error}</p> : null}
      <textarea value={draft} onChange={(event) => setDraft(event.target.value)} disabled={configured !== true || busy} className="min-h-28 w-full rounded-2xl border border-line bg-paper p-3" placeholder={configured === true ? "Ask about a debit, a VAT invoice, or a shareholder loan" : "Unavailable until a key is configured"} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={configured !== true || busy} className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0] disabled:opacity-40" onClick={() => ask(beginner)}>Ask</button>
        <button type="button" disabled={configured !== true || busy} className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-40" onClick={() => { setBeginner(true); void ask(true); }}>{"Explain Like I'm a Beginner"}</button>
      </div>
    </div>
  );
}
