"use client";

import { COMPLETION_PALETTE, isHexColor, normalizeCompletionColor } from "@/lib/completion";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { DoneMark } from "@/components/completion/DoneMark";

export function CompletionSettings() {
  const { data, update, user } = useAcademy();
  const selected = normalizeCompletionColor(data.completionColor);

  function choose(hex: string) {
    if (!isHexColor(hex)) return;
    update((current) => ({ ...current, completionColor: hex.toLowerCase() }));
  }

  return (
    <section className="panel p-5">
      <h2 className="font-display text-3xl">Completion colour</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        A finished lesson, module or level picks up this colour, with a tick so the colour is not the only signal.
        {user ? " It is saved on your account." : " On this device it stays in the browser until you sign in."} Green is the default.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {COMPLETION_PALETTE.map((swatch) => (
          <button
            key={swatch.id}
            type="button"
            aria-pressed={selected === swatch.hex}
            className="rounded-full border px-3 py-1 text-sm"
            style={{ borderColor: swatch.hex, background: selected === swatch.hex ? swatch.hex : "transparent", color: selected === swatch.hex ? "#fbf7f0" : "inherit" }}
            onClick={() => choose(swatch.hex)}
          >
            {swatch.name}
          </button>
        ))}
      </div>
      <label className="mt-4 flex items-center gap-3 text-sm">
        Custom
        <input aria-label="Custom completion colour" type="color" value={selected} onChange={(event) => choose(event.target.value)} className="h-10 w-14 cursor-pointer rounded border border-line bg-paper" />
        <span className="text-muted">{selected}</span>
      </label>
      <p className="mt-4"><DoneMark color={selected} label="This is how a finished card is marked" /></p>
    </section>
  );
}
