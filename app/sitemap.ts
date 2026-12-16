import type { MetadataRoute } from "next";
import { lessons, modules } from "@/lib/content/index";
import { MISSIONS } from "@/content/missions";
import { SCENARIOS } from "@/content/scenarios";

const origin = "https://uae-business-accounting-academy.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = ["", "/start", "/welcome", "/dashboard", "/learn", "/sign-in", "/sign-up", "/account", "/vat", "/corporate-tax", "/simulator", "/scenarios", "/missions", "/calculators", "/tutor", "/templates", "/compliance", "/dictionary", "/quizzes", "/progress"];
  return [
    ...staticPaths.map((path) => ({ url: `${origin}${path || "/"}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.7 })),
    ...modules.map((module) => ({ url: `${origin}/learn/${module.id}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...lessons.map((lesson) => ({ url: `${origin}/learn/${lesson.moduleId}/${lesson.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...MISSIONS.map((mission) => ({ url: `${origin}/missions/${mission.id}`, changeFrequency: "monthly" as const, priority: 0.4 })),
    ...SCENARIOS.map((scenario) => ({ url: `${origin}/scenarios/${scenario.id}`, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
}
