"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { STORAGE_KEY, emptyAcademyData, type AcademyData } from "@/lib/storage/types";

const EMPTY: AcademyData = emptyAcademyData();
let cache: AcademyData = EMPTY;
let loaded = false;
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
    const parsed = JSON.parse(raw) as AcademyData;
    if (parsed.version === 1) cache = { ...emptyAcademyData(), ...parsed };
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function writeStore(next: AcademyData) {
  cache = next;
  loaded = true;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  applyTheme(next.theme);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

interface AcademyContextValue {
  data: AcademyData;
  ready: boolean;
  update: (recipe: (current: AcademyData) => AcademyData) => void;
  reset: () => void;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const data = useSyncExternalStore(subscribe, readStore, () => EMPTY);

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
      ready: true,
      update: (recipe) => writeStore(recipe(readStore())),
      reset: () => writeStore({ ...emptyAcademyData() }),
    }),
    [data],
  );

  return <AcademyContext.Provider value={value}>{children}</AcademyContext.Provider>;
}

export function useAcademy(): AcademyContextValue {
  const value = useContext(AcademyContext);
  if (!value) throw new Error("useAcademy must be used inside AcademyProvider");
  return value;
}
