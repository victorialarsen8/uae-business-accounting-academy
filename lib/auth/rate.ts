export function rateDecision(stamps: number[], now: number, windowMs: number, max: number): { allowed: boolean; retryAfterMs: number } {
  const recent = stamps.filter((stamp) => now - stamp < windowMs && now >= stamp);
  if (recent.length < max) return { allowed: true, retryAfterMs: 0 };
  const oldest = Math.min(...recent);
  return { allowed: false, retryAfterMs: Math.max(0, windowMs - (now - oldest)) };
}

export const SIGN_IN_LIMIT = { windowMs: 15 * 60 * 1000, max: 8 };
export const SIGN_UP_LIMIT = { windowMs: 60 * 60 * 1000, max: 5 };
