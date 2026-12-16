"use client";

import Link from "next/link";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { Guide } from "@/components/guide/Guide";
import { NextCue } from "@/components/guidance/NextCue";
import { courseAction, moduleAction } from "@/lib/learn/flow";

export const primaryClass =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-[#6e1d2b] px-5 py-2.5 text-sm text-[#fbf7f0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8d6b32] disabled:opacity-40";

export const secondaryClass =
  "inline-flex min-h-12 items-center justify-center rounded-full border border-[#6e1d2b] bg-transparent px-5 py-2.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8d6b32]";

export const reviewClass =
  "inline-flex min-h-12 items-center justify-center rounded-full border border-[#1d5c3d] bg-transparent px-5 py-2.5 text-sm text-[#1d5c3d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8d6b32]";

export function CourseCta() {
  const { data } = useAcademy();
  const action = courseAction(data);
  const className = action.tone === "review" ? reviewClass : primaryClass;
  const link = <Link href={action.href} className={className}>{action.label}</Link>;
  return action.tone === "primary" ? <NextCue cueKey={action.href}>{link}</NextCue> : link;
}

export function ModuleCta({ moduleId }: { moduleId: string }) {
  const { data } = useAcademy();
  const action = moduleAction(data, moduleId);
  const className = action.tone === "review" ? reviewClass : primaryClass;
  const link = <Link href={action.href} className={className}>{action.label}</Link>;
  return (
    <div className="flex flex-wrap items-center gap-4">
      {action.tone === "review" ? <Guide layout="hint" pose="complete" say="Module complete." /> : null}
      {action.tone === "primary" ? <NextCue cueKey={`${moduleId}-${action.label}`}>{link}</NextCue> : link}
    </div>
  );
}

export function PathButton({
  pathId,
  href,
  children,
}: {
  pathId: "beginner" | "owner" | "advanced";
  href: string;
  children: React.ReactNode;
}) {
  const { update } = useAcademy();
  return (
    <NextCue cueKey={pathId}>
      <Link
        href={href}
        className={`${primaryClass} mt-4`}
        onClick={() => update((current) => ({ ...current, pathId }))}
      >
        {children}
      </Link>
    </NextCue>
  );
}
