"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { searchAcademy } from "@/lib/search";
import { OWNER_LINE } from "@/lib/brand";
import { isLandingPath } from "@/lib/routes";
import { NAV, navActive } from "@/components/shell/nav";
import { courseSizeShort } from "@/lib/learn/outline";
import { LessonHeaderProgress } from "@/components/progress/LessonHeaderProgress";
import { BrandLockup } from "@/components/brand/BrandLockup";
import { ChatBubble } from "@/components/tutor/ChatBubble";
import { GuestPulse } from "@/components/guests/GuestPulse";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, update, user } = useAcademy();
  const [open, setOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const hits = query.trim() ? searchAcademy(query) : [];

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    let cancel = false;
    fetch("/api/admin")
      .then((response) => {
        if (!cancel) setIsAdmin(response.ok);
      })
      .catch(() => {
        if (!cancel) setIsAdmin(false);
      });
    return () => {
      cancel = true;
    };
  }, [user]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (isLandingPath(pathname)) {
    return (
      <>
        <GuestPulse kind="visit" />
        {children}
      </>
    );
  }

  function cycleTheme() {
    const order = ["system", "light", "dark"] as const;
    const next = order[(order.indexOf(data.theme) + 1) % order.length];
    update((current) => ({ ...current, theme: next }));
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17.5rem_1fr]">
      <aside className={`${open ? "fixed inset-0 z-40" : "hidden"} bg-black/40 lg:static lg:block lg:bg-transparent`}>
        <div className="flex h-full w-[17.5rem] flex-col border-r border-line bg-paper p-5 lg:fixed lg:inset-y-0">
          <Link href="/" className="flex items-start gap-3">
            <Image src="/brand/mark.webp" alt="" width={48} height={48} unoptimized className="mt-0.5 h-12 w-12 shrink-0 rounded-lg" />
            <BrandLockup />
          </Link>
          <div className="gold-rule my-4" />
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto text-sm">
            {isAdmin ? (
              <Link href="/admin" onClick={() => setOpen(false)} className={`rounded-xl px-3 py-2 ${navActive(pathname, "/admin") ? "bg-[#6e1d2b] text-[#fbf7f0]" : "text-ink hover:bg-bg"}`}>
                Admin
              </Link>
            ) : null}
            {NAV.map((item, index) => {
              const active = navActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-3 py-2 ${active ? "bg-[#6e1d2b] text-[#fbf7f0]" : "text-ink hover:bg-bg"}`}
                >
                  <span className="mr-2 text-[0.7rem] text-gold">{String(index + 1).padStart(2, "0")}</span>
                  <span className="inline-block align-middle">
                    <span className="block">{item.label}</span>
                    {item.href === "/learn" ? <span className={`block text-[0.68rem] leading-4 ${active ? "text-[#f3eee4]" : "text-muted"}`}>{courseSizeShort()}</span> : null}
                  </span>
                </Link>
              );
            })}
          </nav>
          <p className="mt-4 text-xs leading-5 text-muted">Educational material. Not tax, legal or audit advice. Certificates are not accredited.</p>
          <p className="mt-2 text-xs text-muted">{OWNER_LINE}</p>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 md:px-8">
          <Link href="/" className="flex min-w-0 shrink items-center gap-2 lg:hidden" aria-label="The Financial Founder">
            <Image src="/brand/mark.webp" alt="" width={36} height={36} unoptimized className="h-9 w-9 shrink-0 rounded-md" />
            <span className="hidden min-[420px]:block"><BrandLockup variant="compact" /></span>
          </Link>
          <button type="button" className="rounded-full border border-line px-3 py-1 text-sm lg:hidden" onClick={() => setOpen(true)}>
            Menu
          </button>
          <button type="button" className="flex-1 rounded-full border border-line bg-paper px-4 py-2 text-left text-sm text-muted" onClick={() => setSearchOpen(true)}>
            Search lessons and the dictionary
          </button>
          <Link href={user ? "/account" : "/sign-in"} className="rounded-full border border-line px-3 py-1 text-sm">{user?.name || data.displayName || "Sign in"}</Link>
          <button type="button" className="rounded-full border border-line px-3 py-1 text-sm" onClick={cycleTheme}>
            {data.theme === "dark" ? "Dark" : data.theme === "light" ? "Light" : "Auto"}
          </button>
          </div>
          <LessonHeaderProgress />
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
        <footer className="px-4 pb-8 text-xs leading-5 text-muted md:px-8">
          Verified against official sources on 14 December 2026, with later cards dated on the card. Figures live in the regulatory files. Progress stays in this browser until you sign in, then it follows the account. {OWNER_LINE}
        </footer>
      </div>
      <GuestPulse kind="visit" />
      <ChatBubble />
      {searchOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 p-4" onClick={() => setSearchOpen(false)}>
          <div className="mx-auto mt-16 max-w-xl rounded-2xl border border-line bg-paper p-4" onClick={(event) => event.stopPropagation()}>
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try gratuity, designated zone, debit"
              className="w-full rounded-xl border border-line bg-bg px-3 py-2 outline-none"
            />
            <ul className="mt-3 max-h-80 overflow-auto">
              {hits.map((hit) => (
                <li key={`${hit.kind}-${hit.href}-${hit.title}`}>
                  <button
                    type="button"
                    className="block w-full rounded-xl px-2 py-2 text-left hover:bg-bg"
                    onClick={() => {
                      router.push(hit.href);
                      setSearchOpen(false);
                    }}
                  >
                    <span className="text-[0.68rem] tracking-wider text-gold uppercase">{hit.kind}</span>
                    <span className="block font-medium">{hit.title}</span>
                    <span className="block text-sm text-muted">{hit.excerpt}</span>
                  </button>
                </li>
              ))}
              {query.trim() && hits.length === 0 ? <li className="px-2 py-3 text-sm text-muted">Nothing matched. Try a shorter word.</li> : null}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
