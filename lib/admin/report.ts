import { lessonDone } from "@/lib/progress";
import { sanitizeAcademyData } from "@/lib/progress/sync";
import { emptyAcademyData, type AcademyData } from "@/lib/storage/types";

const DUBAI = "Asia/Dubai";

export interface CatalogueLesson {
  id: string;
  moduleId: string;
  moduleTitle: string;
  moduleNumber: number;
}

export interface RawLearner {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  lastActive: string | null;
  progressJson: string | null;
  tutorQuestions: number;
}

export interface LoginStamp {
  userId: string;
  at: string;
}

export interface GuestStamp {
  guestId: string;
  kind: "visit" | "lesson";
  at: string;
}

export interface LearnerRow {
  id: string;
  name: string;
  email: string;
  joined: string;
  lastActive: string | null;
  percent: number;
  moduleNumber: number;
  moduleTitle: string;
  lessonNumber: number;
  lessonCount: number;
  lessonLabel: string;
  modulesCompleted: number;
  tutorQuestions: number;
}

export interface FunnelStep {
  moduleNumber: number;
  moduleTitle: string;
  reached: number;
  completed: number;
}

export interface SignInDay {
  day: string;
  label: string;
  signIns: number;
}

export interface AdminReport {
  generatedAt: string;
  totals: {
    learners: number;
    signedInToday: number;
    signedIn7: number;
    signedIn30: number;
    signUpsThisWeek: number;
    averagePercent: number;
    finished: number;
  };
  guests: {
    visitors30: number;
    lessonStarts30: number;
    lessonGuests30: number;
  };
  signIns: SignInDay[];
  funnel: FunnelStep[];
  learners: LearnerRow[];
}

function dayParts(iso: string): { year: number; month: number; day: number } | null {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DUBAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(time));
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  if (!year || !month || !day) return null;
  return { year, month, day };
}

export function dubaiDay(iso: string): string | null {
  const parts = dayParts(iso);
  if (!parts) return null;
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

function shiftDay(iso: string, delta: number): string {
  const parts = dayParts(iso) ?? dayParts(new Date().toISOString())!;
  const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + delta));
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shortDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, date)));
}

function readProgress(json: string | null): AcademyData {
  if (!json) return emptyAcademyData();
  try {
    return sanitizeAcademyData(JSON.parse(json));
  } catch {
    return emptyAcademyData();
  }
}

function modulesOf(catalogue: CatalogueLesson[]): { moduleId: string; moduleTitle: string; moduleNumber: number; lessons: CatalogueLesson[] }[] {
  const groups: { moduleId: string; moduleTitle: string; moduleNumber: number; lessons: CatalogueLesson[] }[] = [];
  for (const lesson of catalogue) {
    const last = groups[groups.length - 1];
    if (!last || last.moduleId !== lesson.moduleId) {
      groups.push({ moduleId: lesson.moduleId, moduleTitle: lesson.moduleTitle, moduleNumber: lesson.moduleNumber, lessons: [lesson] });
    } else {
      last.lessons.push(lesson);
    }
  }
  return groups;
}

export function buildAdminReport(input: {
  now: string;
  catalogue: CatalogueLesson[];
  learners: RawLearner[];
  logins: LoginStamp[];
  guests: GuestStamp[];
}): AdminReport {
  const today = dubaiDay(input.now) ?? shiftDay(new Date().toISOString(), 0);
  const weekStart = shiftDay(input.now, -6);
  const monthStart = shiftDay(input.now, -29);
  const groups = modulesOf(input.catalogue);
  const lessonTotal = input.catalogue.length;
  const rows: LearnerRow[] = input.learners.map((learner) => {
    const data = readProgress(learner.progressJson);
    const done = input.catalogue.filter((lesson) => lessonDone(data, lesson.id)).length;
    const percent = lessonTotal === 0 ? 0 : Math.round((done / lessonTotal) * 100);
    let place = groups[0]
      ? { moduleNumber: groups[0].moduleNumber, moduleTitle: groups[0].moduleTitle, lessonNumber: 1, lessonCount: groups[0].lessons.length }
      : { moduleNumber: 0, moduleTitle: "Not started", lessonNumber: 0, lessonCount: 0 };
    let modulesCompleted = 0;
    for (const group of groups) {
      const finished = group.lessons.filter((lesson) => lessonDone(data, lesson.id)).length;
      if (group.lessons.length > 0 && finished === group.lessons.length) modulesCompleted += 1;
      if (finished < group.lessons.length) {
        const index = group.lessons.findIndex((lesson) => !lessonDone(data, lesson.id));
        place = {
          moduleNumber: group.moduleNumber,
          moduleTitle: group.moduleTitle,
          lessonNumber: index + 1,
          lessonCount: group.lessons.length,
        };
        break;
      }
      place = {
        moduleNumber: group.moduleNumber,
        moduleTitle: group.moduleTitle,
        lessonNumber: group.lessons.length,
        lessonCount: group.lessons.length,
      };
    }
    return {
      id: learner.id,
      name: learner.name,
      email: learner.email,
      joined: learner.createdAt,
      lastActive: learner.lastActive,
      percent,
      moduleNumber: place.moduleNumber,
      moduleTitle: place.moduleTitle,
      lessonNumber: place.lessonNumber,
      lessonCount: place.lessonCount,
      lessonLabel: place.lessonCount ? `Lesson ${place.lessonNumber} of ${place.lessonCount}` : "No lessons",
      modulesCompleted,
      tutorQuestions: learner.tutorQuestions,
    };
  });
  const percents = rows.map((row) => row.percent);
  const averagePercent = percents.length === 0 ? 0 : Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length);
  const inWindow = (start: string) => {
    const ids = new Set<string>();
    for (const login of input.logins) {
      const day = dubaiDay(login.at);
      if (day && day >= start && day <= today) ids.add(login.userId);
    }
    return ids.size;
  };
  const signIns: SignInDay[] = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const day = shiftDay(input.now, -offset);
    const ids = new Set<string>();
    for (const login of input.logins) {
      if (dubaiDay(login.at) === day) ids.add(login.userId);
    }
    signIns.push({ day, label: shortDay(day), signIns: ids.size });
  }
  const funnel: FunnelStep[] = groups.map((group) => {
    let reached = 0;
    let completed = 0;
    for (const learner of input.learners) {
      const data = readProgress(learner.progressJson);
      const finished = group.lessons.filter((lesson) => lessonDone(data, lesson.id)).length;
      if (finished > 0) reached += 1;
      if (group.lessons.length > 0 && finished === group.lessons.length) completed += 1;
    }
    return { moduleNumber: group.moduleNumber, moduleTitle: group.moduleTitle, reached, completed };
  });
  const guestVisitors = new Set<string>();
  const guestLessons = new Set<string>();
  let lessonStarts30 = 0;
  for (const guest of input.guests) {
    const day = dubaiDay(guest.at);
    if (!day || day < monthStart || day > today) continue;
    if (guest.kind === "visit") guestVisitors.add(guest.guestId);
    if (guest.kind === "lesson") {
      lessonStarts30 += 1;
      guestLessons.add(guest.guestId);
    }
  }
  return {
    generatedAt: input.now,
    totals: {
      learners: rows.length,
      signedInToday: inWindow(today),
      signedIn7: inWindow(weekStart),
      signedIn30: inWindow(monthStart),
      signUpsThisWeek: rows.filter((row) => {
        const day = dubaiDay(row.joined);
        return Boolean(day && day >= weekStart && day <= today);
      }).length,
      averagePercent,
      finished: rows.filter((row) => lessonTotal > 0 && row.percent === 100).length,
    },
    guests: {
      visitors30: guestVisitors.size,
      lessonStarts30,
      lessonGuests30: guestLessons.size,
    },
    signIns,
    funnel,
    learners: rows,
  };
}

export function learnersToCsv(rows: LearnerRow[]): string {
  const header = ["Name", "Email", "Joined", "Last active", "Course percent", "Current module", "Lesson", "Modules completed", "Tutor questions"];
  const lines = [header.join(",")];
  for (const row of rows) {
    const cells = [
      row.name,
      row.email,
      row.joined,
      row.lastActive ?? "",
      String(row.percent),
      `${row.moduleNumber}. ${row.moduleTitle}`,
      row.lessonLabel,
      String(row.modulesCompleted),
      String(row.tutorQuestions),
    ];
    lines.push(cells.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","));
  }
  return lines.join("\n");
}
