"use client";

import Link from "next/link";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { CompletionSettings } from "@/components/completion/CompletionSettings";
import { GuidePicker } from "@/components/guide/GuidePicker";
import { LevelProgress } from "@/components/learn/LevelProgress";
import { completionRatio, quizAverage } from "@/lib/progress";

export default function AccountPage() {
  const { data, user, update, refreshSession, reset } = useAcademy();
  const [name, setName] = useState(user?.name ?? data.displayName);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState("");

  async function saveName() {
    const trimmed = name.trim();
    update((current) => ({ ...current, displayName: trimmed }));
    if (!user) {
      setMessage("Saved on this device.");
      return;
    }
    const response = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    const payload = (await response.json()) as { ok?: boolean; message?: string };
    setMessage(payload.ok ? "Saved on your account." : (payload.message ?? "Saved on this device."));
    await refreshSession();
  }

  async function signOut() {
    await fetch("/api/auth/sign-out", { method: "POST" });
    await refreshSession();
  }

  async function remove() {
    if (confirm !== "DELETE") return;
    await fetch("/api/account", { method: "DELETE" });
    reset();
    await refreshSession();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">The Financial Founder</p>
      <h1 className="font-display text-5xl">{user ? user.name : "Your settings"}</h1>
      <p className="leading-7 text-muted">{user ? `${user.email}. Progress follows this account.` : "You are browsing as a guest. Progress and the completion colour stay in this browser until you sign in."}</p>
      {user ? null : <p><Link className="text-gold" href="/sign-in">Sign in</Link> or <Link className="text-gold" href="/sign-up">create an account</Link>.</p>}
      <LevelProgress />
      <p className="text-sm">{Math.round(completionRatio(data) * 100)}% of lessons · quiz average {quizAverage(data) === null ? "not started" : `${Math.round((quizAverage(data) ?? 0) * 100)}%`}</p>
      <section className="panel p-5">
        <h2 className="font-display text-3xl">Profile</h2>
        <label className="mt-3 block text-sm">Name
          <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <button type="button" className="mt-3 rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={() => void saveName()}>Save name</button>
        {message ? <p className="mt-2 text-sm">{message}</p> : null}
      </section>
      <GuidePicker />
      <CompletionSettings />
      {user ? (
        <section className="panel p-5">
          <h2 className="font-display text-3xl">Sign out or delete</h2>
          <button type="button" className="mt-3 rounded-full border border-line px-4 py-2 text-sm" onClick={() => void signOut()}>Sign out</button>
          <label className="mt-4 block text-sm">Type DELETE to remove the account and its saved progress.
            <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          </label>
          <button type="button" className="mt-3 rounded-full border border-line px-4 py-2 text-sm" onClick={() => void remove()}>Delete account</button>
        </section>
      ) : null}
    </div>
  );
}
