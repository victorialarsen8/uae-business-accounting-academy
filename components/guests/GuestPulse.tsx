"use client";

import { useEffect } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";

const GUEST_KEY = "uaa.guest";

function guestId(): string {
  const existing = localStorage.getItem(GUEST_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const next = crypto.randomUUID();
  localStorage.setItem(GUEST_KEY, next);
  return next;
}

export function GuestPulse({ kind, lessonId }: { kind: "visit" | "lesson"; lessonId?: string }) {
  const { user, ready } = useAcademy();
  useEffect(() => {
    if (!ready || user) return;
    const mark = kind === "visit" ? "uaa.guest.visit" : `uaa.guest.lesson.${lessonId || "unknown"}`;
    if (sessionStorage.getItem(mark)) return;
    sessionStorage.setItem(mark, "1");
    void fetch("/api/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestId: guestId(), kind }),
    });
  }, [ready, user, kind, lessonId]);
  return null;
}
