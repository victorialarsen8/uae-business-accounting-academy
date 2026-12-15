"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { sanitizeAcademyData, resolveFirstSignIn } from "@/lib/progress/sync";
import { STORAGE_KEY, emptyAcademyData, type AcademyData } from "@/lib/storage/types";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

const EMPTY: AcademyData = emptyAcademyData();
let cache: AcademyData = EMPTY;
let loaded = false;
let remote = false;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function applyTheme(theme: AcademyData["theme"]) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

function readStore(): AcademyData {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cache;
    cache = sanitizeAcademyData(JSON.parse(raw));
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function persistLocal(next: AcademyData) {
  cache = sanitizeAcademyData(next);
  loaded = true;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  applyTheme(cache.theme);
  listeners.forEach((listener) => listener());
}

function queueRemote(next: AcademyData) {
  if (!remote) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    void fetch("/api/progress", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: next }),
    });
  }, 400);
}

function writeStore(next: AcademyData) {
  persistLocal(next);
  queueRemote(cache);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

interface AcademyContextValue {
  data: AcademyData;
  ready: boolean;
  user: SessionUser | null;
  accounts: boolean;
  update: (recipe: (current: AcademyData) => AcademyData) => void;
  reset: () => void;
  refreshSession: () => Promise<void>;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const data = useSyncExternalStore(subscribe, readStore, () => EMPTY);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [accounts, setAccounts] = useState(false);
  const [ready, setReady] = useState(false);

  async function refreshSession() {
    const session = await fetch("/api/auth/session").then((response) => response.json() as Promise<{ user: SessionUser | null; accounts?: boolean }>);
    setAccounts(Boolean(session.accounts));
    setUser(session.user);
    remote = Boolean(session.user);
    if (!session.user) return;
    const progress = await fetch("/api/progress").then((response) => response.json() as Promise<{ record: { data: AcademyData; imported: boolean } | null }>);
    const decision = resolveFirstSignIn(progress.record, readStore());
    if (decision.write) {
      await fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: decision.data }),
      });
    }
    persistLocal(decision.data);
  }

  useEffect(() => {
    refreshSession().finally(() => setReady(true));
  }, []);

  useEffect(() => {
    applyTheme(data.theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme(data.theme);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [data.theme]);

  const value = useMemo<AcademyContextValue>(
    () => ({
      data,
      ready,
      user,
      accounts,
      update: (recipe) => writeStore(recipe(readStore())),
      reset: () => writeStore(emptyAcademyData()),
      refreshSession,
    }),
    [data, ready, user, accounts],
  );

  return <AcademyContext.Provider value={value}>{children}</AcademyContext.Provider>;
}

export function useAcademy(): AcademyContextValue {
  const value = useContext(AcademyContext);
  if (!value) throw new Error("useAcademy must be used inside AcademyProvider");
  return value;
}
