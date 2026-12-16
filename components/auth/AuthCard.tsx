"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { primaryClass } from "@/components/actions/Actions";
import { sanitizeAcademyData } from "@/lib/progress/sync";
import { STORAGE_KEY, emptyAcademyData } from "@/lib/storage/types";
import { postAuthPath } from "@/lib/welcome";

export function AuthCard({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { refreshSession } = useAcademy();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const signingIn = mode === "sign-in";

  function invalid(): string | null {
    if (!signingIn && !name.trim()) return "Enter the name you want on the account.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a real email address.";
    if (password.length < 10) return signingIn ? "Enter your password. It is at least 10 characters." : "Use a password of at least 10 characters.";
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = invalid();
    if (problem) {
      setMessage(problem);
      return;
    }
    setBusy(true);
    setMessage("");
    const response = await fetch(signingIn ? "/api/auth/sign-in" : "/api/auth/sign-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });
    const payload = (await response.json()) as { ok?: boolean; message?: string };
    setBusy(false);
    if (!payload.ok) {
      setMessage(payload.message ?? "That did not go through.");
      return;
    }
    await refreshSession();
    let data = emptyAcademyData();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) data = sanitizeAcademyData(JSON.parse(raw));
    } catch {
      data = emptyAcademyData();
    }
    router.push(postAuthPath(mode, data));
  }

  return (
    <div className="mx-auto max-w-md">
      <Image src="/brand/mark.webp" alt="" width={72} height={72} unoptimized className="h-[4.5rem] w-[4.5rem] rounded-xl" />
      <p className="mt-4 text-xs tracking-[0.18em] text-gold uppercase">UAE business accounting academy</p>
      <p className="font-display text-3xl">The Financial Founder</p>
      <p className="mt-4 text-xs tracking-[0.18em] text-gold uppercase">Learner account</p>
      <h1 className="font-display mt-2 text-5xl">{signingIn ? "Sign in" : "Create an account"}</h1>
      <p className="mt-3 leading-7 text-muted">Guests can keep learning on this device. An account carries the same progress to the next one. The first sign-in imports what is already saved in this browser.</p>
      <form className="panel mt-6 space-y-3 p-5" onSubmit={submit}>
        {signingIn ? null : (
          <label className="block text-sm">Name
            <input required className="mt-1 min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="block text-sm">Email
          <input required className="mt-1 min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" aria-invalid={Boolean(message)} />
        </label>
        <label className="block text-sm">Password
          <span className="mt-1 flex gap-2">
            <input required minLength={10} className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={signingIn ? "current-password" : "new-password"} aria-invalid={Boolean(message)} />
            <button type="button" className="min-h-12 shrink-0 rounded-full border border-line px-3 text-sm" onClick={() => setShowPassword((current) => !current)}>{showPassword ? "Hide" : "Show"}</button>
          </span>
        </label>
        <button type="submit" disabled={busy} className={primaryClass}>{busy ? (signingIn ? "Signing in…" : "Creating account…") : signingIn ? "Sign in" : "Create account"}</button>
        {message ? <p className="text-sm leading-6 text-bad" role="alert">{message}</p> : null}
      </form>
      <p className="mt-4 text-sm">
        {signingIn ? <Link className="text-gold" href="/sign-up">Need an account?</Link> : <Link className="text-gold" href="/sign-in">Already have one?</Link>}
      </p>
    </div>
  );
}
