"use client";

import Image from "next/image";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { GUIDE_CHARACTERS, guideIdOrDefault } from "@/lib/characters";

export function GuidePicker({ prompt = false }: { prompt?: boolean }) {
  const { data, update } = useAcademy();
  if (prompt && data.guideId) return null;
  const selected = guideIdOrDefault(data.guideId);

  return (
    <section className="panel p-5" aria-labelledby="choose-guide">
      <h2 id="choose-guide" className="font-display text-3xl">Choose your guide</h2>
      <p className="mt-2 text-sm leading-6 text-muted">The guide walks the lessons with you. More guides can be added later.</p>
      <div className="mt-4 flex flex-wrap gap-3" role="listbox" aria-label="Guides">
        {GUIDE_CHARACTERS.map((character) => {
          const active = selected === character.id && Boolean(data.guideId);
          return (
            <button
              key={character.id}
              type="button"
              role="option"
              aria-selected={active || (!data.guideId && character.id === selected)}
              className={`flex items-center gap-3 rounded-2xl border px-3 py-2 text-left ${active || (!data.guideId && character.id === selected) ? "border-[#6e1d2b] bg-[#6e1d2b] text-[#fbf7f0]" : "border-line"}`}
              onClick={() => update((current) => ({ ...current, guideId: character.id }))}
            >
              <Image src={character.thumbnail} alt="" width={96} height={115} unoptimized className="h-14 w-14 rounded-full object-cover object-top" />
              <span>
                <span className="block text-sm font-medium">{character.label}</span>
                <span className={`block text-xs ${active ? "text-[#f3eee4]" : "text-muted"}`}>{character.gender}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
