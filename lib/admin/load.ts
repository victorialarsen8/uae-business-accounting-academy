import { buildAdminReport, type AdminReport, type GuestStamp, type RawLearner } from "@/lib/admin/report";
import { readSession } from "@/lib/auth/http";
import { lessons, lessonsInModule, modules } from "@/lib/content/index";
import { rpc } from "@/lib/data/rpc";

interface AdminPayload {
  ok: boolean;
  users?: { id: string; email: string; name: string; createdAt: string; lastActive: string | null }[];
  progress?: { userId: string; dataJson: string }[];
  logins?: { userId: string; at: string }[];
  usage?: { userId: string; questions: number }[];
  guests?: { guestId: string; kind: string; at: string }[];
}

export async function loadAdminReport(): Promise<AdminReport | null> {
  const user = await readSession();
  if (!user) return null;
  const payload = await rpc<AdminPayload>("adminReport", { email: user.email });
  if (!payload?.ok || !payload.users) return null;
  const progress = new Map((payload.progress ?? []).map((row) => [row.userId, row.dataJson]));
  const questions = new Map((payload.usage ?? []).map((row) => [row.userId, Number(row.questions) || 0]));
  const learners: RawLearner[] = payload.users.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    createdAt: row.createdAt,
    lastActive: row.lastActive,
    progressJson: progress.get(row.id) ?? null,
    tutorQuestions: questions.get(row.id) ?? 0,
  }));
  const guests: GuestStamp[] = (payload.guests ?? []).flatMap((row) => {
    if (row.kind !== "visit" && row.kind !== "lesson") return [];
    return [{ guestId: row.guestId, kind: row.kind, at: row.at }];
  });
  const catalogue = modules.flatMap((module) =>
    lessonsInModule(module.id).map((lesson) => ({
      id: lesson.id,
      moduleId: module.id,
      moduleTitle: module.title,
      moduleNumber: module.number,
    })),
  );
  return buildAdminReport({
    now: new Date().toISOString(),
    catalogue: catalogue.length ? catalogue : lessons.map((lesson) => ({ id: lesson.id, moduleId: lesson.moduleId, moduleTitle: lesson.moduleId, moduleNumber: 0 })),
    learners,
    logins: payload.logins ?? [],
    guests,
  });
}
