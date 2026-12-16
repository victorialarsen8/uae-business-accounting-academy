"use client";

import Image from "next/image";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { GUIDE_CHARACTERS, guideById, guideIdOrDefault } from "@/lib/characters";

export function GuidePicker({ prompt = false }: { prompt?: boolean }) {
  const { data, update } = useAcademy();
  if (prompt && data.guideId) return null;
  const selected = guideIdOrDefault(data.guideId);
  const guide = guideById(selected);

  return (
    <section className="panel p-5" aria-labelledby="choose-guide">
      <h2 id="choose-guide" className="font-display text-3xl">Choose your guide</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{"Pick the guide you'd like to learn with. You can change this anytime in Settings."}</p>
      <p className="mt-1 text-sm text-muted">{"You'll learn with "}{guide.name}.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" role="listbox" aria-label="Guides">
        {GUIDE_CHARACTERS.map((character) => {
          const chosen = character.id === selected;
          return (
            <button
              key={character.id}
              type="button"
              role="option"
              aria-selected={chosen}
              aria-label={`${character.name}. ${character.description}`}
              className={`relative flex min-h-12 flex-col items-center gap-2 rounded-2xl border px-3 py-3 text-center ${chosen ? "border-[#6e1d2b] bg-[#6e1d2b] text-[#fbf7f0]" : "border-line bg-bg"}`}
              onClick={() => update((current) => ({ ...current, guideId: character.id }))}
            >
              {chosen ? (
                <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#fbf7f0] text-xs font-semibold text-[#6e1d2b]" aria-hidden="true">✓</span>
              ) : null}
              <Image src={character.thumbnail} alt="" width={96} height={115} unoptimized loading="lazy" className="h-16 w-16 rounded-full object-cover object-top" />
              <span className="text-sm font-medium leading-5">{character.name}</span>
              <span className={`text-xs leading-4 ${chosen ? "text-[#f3eee4]" : "text-muted"}`}>{character.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
