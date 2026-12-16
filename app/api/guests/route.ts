import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { limited, recordAttempt, sameOrigin } from "@/lib/auth/http";
import { rpc } from "@/lib/data/rpc";

const GUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const instant = false;

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { guestId?: string; kind?: string };
  const guestId = String(body.guestId || "");
  const kind = body.kind === "lesson" ? "lesson" : body.kind === "visit" ? "visit" : "";
  if (!kind || !GUEST_ID.test(guestId)) return new Response(null, { status: 400 });
  const bucket = `guest:${guestId}`;
  const gate = await limited(bucket, 60 * 60 * 1000, 40);
  if (!gate.allowed) return new Response(null, { status: 429 });
  await recordAttempt(bucket);
  await rpc("recordGuest", { id: randomUUID(), guestId, kind, at: new Date().toISOString() });
  return new Response(null, { status: 204 });
}
