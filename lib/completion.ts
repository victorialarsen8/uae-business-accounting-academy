export const DEFAULT_COMPLETION = "#1d5c3d";

export const COMPLETION_PALETTE = [
  { id: "grove", name: "Grove", hex: "#1d5c3d" },
  { id: "sage", name: "Sage", hex: "#3f6f52" },
  { id: "gold", name: "Gold", hex: "#8d6b32" },
  { id: "burgundy", name: "Burgundy", hex: "#6e1d2b" },
  { id: "ink", name: "Charcoal", hex: "#1e1a17" },
  { id: "sea", name: "Gulf blue", hex: "#1e4d5c" },
] as const;

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function normalizeCompletionColor(value: string | undefined | null): string {
  return value && isHexColor(value) ? value.toLowerCase() : DEFAULT_COMPLETION;
}

function linear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const color = normalizeCompletionColor(hex);
  const r = linear(parseInt(color.slice(1, 3), 16));
  const g = linear(parseInt(color.slice(3, 5), 16));
  const b = linear(parseInt(color.slice(5, 7), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function foregroundOn(hex: string): "#1e1a17" | "#fbf7f0" {
  return relativeLuminance(hex) > 0.42 ? "#1e1a17" : "#fbf7f0";
}

export function completionTint(hex: string): string {
  const color = normalizeCompletionColor(hex);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, 0.16)`;
}
