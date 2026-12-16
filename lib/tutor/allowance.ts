import { GUEST_DAILY, LEARNER_DAILY, type TutorRole } from "@/lib/tutor/caps";

export function dailyLimit(role: TutorRole): number {
  return role === "learner" ? LEARNER_DAILY : GUEST_DAILY;
}

export function questionsLeft(role: TutorRole, personal: number, bumped: boolean): number {
  return Math.max(0, dailyLimit(role) - personal - (bumped ? 1 : 0));
}
