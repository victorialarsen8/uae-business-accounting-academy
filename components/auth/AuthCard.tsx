"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";

export function AuthCard({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { refreshSession } = useAcademy();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const signingIn = mode === "sign-in";

  async function submit(event: FormEvent) {
    event.preventDefault();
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
    router.push("/dashboard");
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
            <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="block text-sm">Email
          <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        </label>
        <label className="block text-sm">Password
          <input className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={signingIn ? "current-password" : "new-password"} />
        </label>
        <button type="submit" disabled={busy} className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0] disabled:opacity-40">{signingIn ? "Sign in" : "Create account"}</button>
        {message ? <p className="text-sm leading-6">{message}</p> : null}
      </form>
      <p className="mt-4 text-sm">
        {signingIn ? <Link className="text-gold" href="/sign-up">Need an account?</Link> : <Link className="text-gold" href="/sign-in">Already have one?</Link>}
      </p>
    </div>
  );
}
