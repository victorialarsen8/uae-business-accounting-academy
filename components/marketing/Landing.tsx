"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { modules } from "@/lib/content/index";
import { PATHS } from "@/lib/paths";
import { CourseCta } from "@/components/actions/Actions";
import { Guide } from "@/components/guide/Guide";
import { AUDIENCE_LINE, FOOTER_CREDIT, OWNER_ABOUT, OWNER_PURPOSE } from "@/lib/brand";
import { courseAction } from "@/lib/learn/flow";
import { recommendedLesson } from "@/lib/progress";

const GROUPS = [
  { title: "The books", blurb: "What the numbers mean, and how a company is separate from its owner.", ids: ["m01", "m02", "m03", "m04"] },
  { title: "Statements and tax", blurb: "Profit, cash, VAT at 5%, and corporate tax at 0% then 9%.", ids: ["m05", "m06", "m07", "m08"] },
  { title: "Running the company", blurb: "Trading, payroll, ratios and the checks an owner can run.", ids: ["m09", "m10", "m11", "m12"] },
  { title: "Groups", blurb: "Several companies, internal invoices, and foreign-currency sales.", ids: ["m13"] },
];

const FEATURES = [
  { title: "Simulations", text: "Move VAT, slide corporate tax, and post a journal you can see balance." },
  { title: "Branching stories", text: "Choose what you would do, then read the consequence." },
  { title: "Case missions", text: "Sort an inbox, tick the bank, and enter the VAT for a classroom month." },
  { title: "Listen recaps", text: "A short recording of each lesson, with the browser voice if the file is missing." },
  { title: "AI tutor", text: "Ask in plain language. Answers stay inside the course, and say when a figure is to be verified." },
  { title: "Progress", text: "A tick and your colour when a lesson is done. It stays on this device until you sign in." },
];

function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setShown(true);
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <section ref={ref} className={shown ? "reveal-on" : "reveal"}>{children}</section>;
}

export function Landing() {
  const { user, data } = useAcademy();
  const next = recommendedLesson(data);
  const returning = Boolean(user) || Object.keys(data.completedLessons).length > 0;
  const continueHref = next?.href ?? "/dashboard";
  const action = courseAction(data);

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/brand/mark.webp" alt="" width={44} height={44} unoptimized className="h-11 w-11 rounded-xl" />
          <span className="leading-tight"><span className="block text-[0.65rem] tracking-[0.16em] text-gold uppercase">UAE business accounting academy</span><span className="font-display text-lg">The Financial Founder</span></span>
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/start" className="hidden sm:inline">Start here</Link>
          <Link href={user ? "/dashboard" : "/sign-in"} className="rounded-full border border-line px-3 py-1">{user ? "Dashboard" : "Sign in"}</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-16 md:grid-cols-[1.1fr_0.9fr] md:pt-16">
          <div>
            <p className="text-xs tracking-[0.22em] text-gold uppercase">UAE business accounting academy</p>
            <h1 className="font-display mt-3 text-5xl leading-none md:text-7xl">The Financial Founder</h1>
            <p className="font-display mt-4 text-3xl leading-tight md:text-4xl">Learn the books behind a UAE business.</p>
            <p className="mt-5 max-w-xl text-lg leading-8 text-muted">{AUDIENCE_LINE}</p>
            <p className="mt-3 text-sm text-muted">In dirhams. Educational, not a filing.</p>
            <Guide pose="introduce" say="I'll walk you through the books." className="mt-6" />
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {returning ? (
                <Link href={continueHref} className="rounded-full bg-[#6e1d2b] px-5 py-3 text-sm text-[#fbf7f0]">Continue where you left off</Link>
              ) : (
                <CourseCta />
              )}
              <Link href={returning ? "/start" : "/sign-in"} className="rounded-full border border-line px-5 py-3 text-sm">{returning ? "Start learning" : "Sign in"}</Link>
            </div>
          </div>
          <Image src="/brand/mark.webp" alt="The Financial Founder mark" width={420} height={420} unoptimized priority className="mx-auto h-auto w-64 md:w-full md:max-w-md" />
        </section>

        <Reveal>
          <div className="mx-auto max-w-6xl px-5 py-12">
            <h2 className="font-display text-4xl">What you will learn</h2>
            <p className="mt-3 max-w-2xl leading-7 text-muted">Thirteen modules. The early ones build the books. Tax comes after you can read an invoice and a profit figure.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {GROUPS.map((group) => (
                <article key={group.title} className="panel p-5">
                  <h3 className="font-display text-2xl">{group.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{group.blurb}</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {modules.filter((module) => group.ids.includes(module.id)).map((module) => (
                      <li key={module.id}>{module.number}. {module.title}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="mx-auto max-w-6xl px-5 py-12">
            <h2 className="font-display text-4xl">Three ways in</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {PATHS.map((path) => (
                <article key={path.id} className="panel p-5">
                  <h3 className="font-display text-2xl">{path.title}</h3>
                  <p className="mt-2 text-sm leading-6">{path.summary}</p>
                  <Link href="/start" className="mt-4 inline-block text-sm text-gold">See where it starts</Link>
                </article>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="mx-auto max-w-6xl px-5 py-12">
            <h2 className="font-display text-4xl">You do the work, not only read it</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <article key={feature.title} className="panel p-5">
                  <h3 className="font-display text-2xl">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="mx-auto max-w-6xl px-5 py-12">
            <h2 className="font-display text-4xl">How it works</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                ["1", "Choose a path", "Beginner, business owner, or advanced and group finance."],
                ["2", "Work a lesson", "Read it, listen, try the exercise, and ask the tutor if a word sticks."],
                ["3", "Keep the tick", "A finished lesson takes your colour. Sign in when you want it on another device."],
              ].map(([step, title, text]) => (
                <li key={step} className="panel p-5">
                  <p className="text-xs text-gold">{step}</p>
                  <h3 className="font-display mt-2 text-2xl">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        <Reveal>
          <div className="mx-auto max-w-3xl px-5 py-12">
            <h2 className="font-display text-4xl">Questions</h2>
            <dl className="mt-6 space-y-5">
              <div>
                <dt className="font-medium">Is it free?</dt>
                <dd className="mt-1 leading-7 text-muted">Yes. The lessons, stories and tutor run on free plans. Nothing here is a paid certificate.</dd>
              </div>
              <div>
                <dt className="font-medium">How long does it take?</dt>
                <dd className="mt-1 leading-7 text-muted">About 20 to 25 hours if you do the exercises, quizzes, recaps, stories and missions, not only the reading.</dd>
              </div>
              <div>
                <dt className="font-medium">Where do the figures come from?</dt>
                <dd className="mt-1 leading-7 text-muted">Verified figures follow official FTA and Ministry of Finance guidance, including VAT at 5% and corporate tax at 0% up to AED 375,000 and 9% above. Anything still open is marked to be verified. This is not tax, legal or audit advice.</dd>
              </div>
            </dl>
          </div>
        </Reveal>

        <section id="about" className="mx-auto max-w-3xl px-5 py-12">
          <h2 className="font-display text-4xl">About</h2>
          <p className="mt-4 text-lg leading-8">{OWNER_ABOUT}</p>
          <p className="mt-3 leading-7 text-muted">{OWNER_PURPOSE}</p>
        </section>

        <section className="bg-[#6e1d2b] text-[#fbf7f0]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-5 py-14">
            <div>
              <h2 className="font-display text-4xl">Begin with one path.</h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-[#f3eee4]">Start here tells you which lesson to open first.</p>
            </div>
            <Link href={action.href} className="rounded-full bg-[#fbf7f0] px-5 py-3 text-sm text-[#6e1d2b]">{action.label}</Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-xs leading-5 text-muted">
        <p>{FOOTER_CREDIT}</p>
        <p>Educational material. Not tax, legal or audit advice.</p>
        <Link href="/dashboard">Enter the academy</Link>
      </footer>
    </div>
  );
}
