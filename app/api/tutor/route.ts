import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { readSession } from "@/lib/auth/http";
import { dataConfigured, rpc } from "@/lib/data/rpc";
import { questionsLeft } from "@/lib/tutor/allowance";
import { composeTutorReply } from "@/lib/tutor/reply";

const MODEL = process.env.CLOUDFLARE_AI_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast";
const GUEST_COOKIE = "uaa_guest";

function dayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function aiConfigured(): boolean {
  return dataConfigured();
}

async function guestId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(GUEST_COOKIE)?.value;
  if (existing) return existing;
  const created = randomBytes(16).toString("hex");
  jar.set(GUEST_COOKIE, created, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 400 });
  return created;
}

async function workersComplete(system: string, user: string): Promise<string | null> {
  const result = await rpc<{ ok?: boolean; text?: string }>("complete", { system, user, model: MODEL });
  const text = result?.text?.trim();
  return text || null;
}

export async function GET() {
  const user = await readSession();
  const subject = user ? `user:${user.id}` : `guest:${createHash("sha256").update(await guestId()).digest("hex").slice(0, 16)}`;
  const usage = await rpc<{ personal: number; global: number }>("getUsage", { day: dayKey(), subject });
  const role = user ? "learner" : "guest";
  return Response.json({
    configured: aiConfigured(),
    mode: aiConfigured() ? "workers-ai" : "course-library",
    remaining: questionsLeft(role, usage?.personal ?? 0, false),
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    messages?: { role?: string; content?: string }[];
    explainLikeBeginner?: boolean;
    page?: { title?: string; excerpt?: string };
  };
  const question = (body.messages ?? []).filter((message) => message?.role === "user" && typeof message.content === "string").at(-1)?.content?.trim() ?? "";
  if (!question) {
    const empty = await composeTutorReply({
      question: "lesson",
      beginner: false,
      role: "guest",
      personal: 0,
      global: 0,
      configured: false,
      complete: async () => null,
    });
    return Response.json({ ...empty, answer: "Ask a question about a debit, a VAT invoice, a tax group, or a foreign-currency sale." });
  }

  const user = await readSession();
  const subject = user ? `user:${user.id}` : `guest:${createHash("sha256").update(await guestId()).digest("hex").slice(0, 16)}`;
  const usage = await rpc<{ personal: number; global: number }>("getUsage", { day: dayKey(), subject });
  const personal = usage?.personal ?? 0;
  const global = usage?.global ?? 0;
  const configured = aiConfigured() && usage !== null;

  const role = user ? "learner" : "guest";
  const page = body.page?.title
    ? { title: String(body.page.title).slice(0, 160), excerpt: String(body.page.excerpt ?? "").slice(0, 500) }
    : undefined;
  const reply = await composeTutorReply({
    question: question.slice(0, 2000),
    beginner: Boolean(body.explainLikeBeginner),
    role,
    personal,
    global,
    configured,
    page,
    complete: async (system, text) => {
      await rpc("bumpUsage", { day: dayKey(), subject });
      return workersComplete(system, text);
    },
  });
  const bumped = configured && !reply.capped;
  return Response.json({ ...reply, remaining: questionsLeft(role, personal, bumped) });
}
