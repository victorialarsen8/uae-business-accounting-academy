export const GUEST_DAILY = 5;
export const LEARNER_DAILY = 30;
export const GLOBAL_DAILY = 150;

export type TutorRole = "guest" | "learner";

export function capDecision(input: { role: TutorRole; personal: number; global: number }): { allowed: boolean; reason: "ok" | "personal" | "global" } {
  if (input.global >= GLOBAL_DAILY) return { allowed: false, reason: "global" };
  const personalCap = input.role === "learner" ? LEARNER_DAILY : GUEST_DAILY;
  if (input.personal >= personalCap) return { allowed: false, reason: "personal" };
  return { allowed: true, reason: "ok" };
}
