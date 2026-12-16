import { normalizeCompletionColor } from "@/lib/completion";
import { emptyAcademyData, type AcademyData } from "@/lib/storage/types";

export function sanitizeAcademyData(input: unknown): AcademyData {
  const base = emptyAcademyData();
  if (!input || typeof input !== "object") return base;
  const raw = input as Partial<AcademyData>;
  const theme = raw.theme === "light" || raw.theme === "dark" || raw.theme === "system" ? raw.theme : "system";
  return {
    ...base,
    ...raw,
    version: 1,
    theme,
    displayName: typeof raw.displayName === "string" ? raw.displayName.slice(0, 80) : "",
    notebook: typeof raw.notebook === "string" ? raw.notebook.slice(0, 20000) : "",
    completionColor: normalizeCompletionColor(typeof raw.completionColor === "string" ? raw.completionColor : undefined),
    completedLessons: raw.completedLessons && typeof raw.completedLessons === "object" ? raw.completedLessons : {},
    quizResults: raw.quizResults && typeof raw.quizResults === "object" ? raw.quizResults : {},
    notes: raw.notes && typeof raw.notes === "object" ? raw.notes : {},
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks.filter((item) => typeof item === "string").slice(0, 500) : [],
    simulator: raw.simulator && typeof raw.simulator === "object" ? raw.simulator : {},
    missions: raw.missions && typeof raw.missions === "object" ? raw.missions : {},
    scenarios: raw.scenarios && typeof raw.scenarios === "object" ? raw.scenarios : {},
    pathId: raw.pathId === "beginner" || raw.pathId === "owner" || raw.pathId === "advanced" ? raw.pathId : undefined,
    guideId: typeof raw.guideId === "string" && /^[a-z0-9-]{1,40}$/.test(raw.guideId) ? raw.guideId : undefined,
    welcomed: raw.welcomed === true,
  };
}

export function hasLearnerProgress(data: AcademyData): boolean {
  const notes = Object.values(data.notes).some((note) => note.trim().length > 0);
  return (
    Object.keys(data.completedLessons).length > 0 ||
    Object.keys(data.quizResults).length > 0 ||
    notes ||
    data.bookmarks.length > 0 ||
    Object.keys(data.simulator).length > 0 ||
    Object.keys(data.missions).length > 0 ||
    Object.keys(data.scenarios).length > 0 ||
    data.notebook.trim().length > 0 ||
    data.displayName.trim().length > 0 ||
    normalizeCompletionColor(data.completionColor) !== normalizeCompletionColor(undefined)
  );
}

export function resolveFirstSignIn(
  server: { data: unknown; imported: boolean } | null,
  local: AcademyData,
): { data: AcademyData; write: boolean } {
  const localData = sanitizeAcademyData(local);
  if (server?.imported) {
    return { data: sanitizeAcademyData(server.data), write: false };
  }
  const serverData = server ? sanitizeAcademyData(server.data) : null;
  if (serverData && hasLearnerProgress(serverData)) {
    return { data: serverData, write: false };
  }
  if (hasLearnerProgress(localData)) {
    return { data: localData, write: true };
  }
  return { data: serverData ?? localData, write: false };
}
