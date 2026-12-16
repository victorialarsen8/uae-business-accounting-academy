"use client";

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
              className={`relative flex h-full min-h-12 flex-col items-center gap-2 rounded-2xl border px-2 pt-2 pb-3 text-center ${chosen ? "border-[#6e1d2b] bg-[#6e1d2b] text-[#fbf7f0]" : "border-line bg-bg"}`}
              onClick={() => update((current) => ({ ...current, guideId: character.id }))}
            >
              {chosen ? (
                <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#fbf7f0] text-xs font-semibold text-[#6e1d2b]" aria-hidden="true">✓</span>
              ) : null}
              <span className="guide-picker-slot">
                {/* Native img so the 192/384/576 srcset is kept. next/image drops it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={character.thumbnail}
                  srcSet={`${character.thumbnail} 192w, ${character.thumbnail.replace("avatar.webp", "avatar@2x.webp")} 384w, ${character.thumbnail.replace("avatar.webp", "avatar@3x.webp")} 576w`}
                  sizes="(max-width: 640px) 42vw, 168px"
                  alt={`${character.name}. ${character.description}`}
                  width={192}
                  height={160}
                  loading="lazy"
                  decoding="async"
                  className="guide-picker-figure"
                />
              </span>
              <span className="text-sm font-medium leading-5">{character.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
