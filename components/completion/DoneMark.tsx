import { completionTint, foregroundOn, normalizeCompletionColor } from "@/lib/completion";

export function DoneMark({ color, label = "Completed" }: { color: string; label?: string }) {
  const ink = foregroundOn(color);
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: normalizeCompletionColor(color), color: ink }}>
      <span aria-hidden="true">✓</span>
      <span>{label}</span>
    </span>
  );
}

export function doneCardStyle(done: boolean, color: string): { borderColor: string; background: string } | undefined {
  if (!done) return undefined;
  const ink = normalizeCompletionColor(color);
  return { borderColor: ink, background: completionTint(ink) };
}
