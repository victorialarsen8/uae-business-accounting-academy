import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { readSession } from "@/lib/auth/http";
import { rpc } from "@/lib/data/rpc";
import { composeTutorReply } from "@/lib/tutor/reply";

const MODEL = process.env.CLOUDFLARE_AI_MODEL || "@cf/meta/llama-3.1-8b-instruct";
const GUEST_COOKIE = "uaa_guest";

function dayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function aiConfigured(): boolean {
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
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
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !token) return null;
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { result?: { response?: string } };
  return payload.result?.response ?? null;
}

export async function GET() {
  return Response.json({ configured: aiConfigured(), mode: aiConfigured() ? "workers-ai" : "course-library" });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { messages?: { role?: string; content?: string }[]; explainLikeBeginner?: boolean };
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

  const reply = await composeTutorReply({
    question: question.slice(0, 2000),
    beginner: Boolean(body.explainLikeBeginner),
    role: user ? "learner" : "guest",
    personal,
    global,
    configured,
    complete: async (system, text) => {
      await rpc("bumpUsage", { day: dayKey(), subject });
      return workersComplete(system, text);
    },
  });
  return Response.json(reply);
}
