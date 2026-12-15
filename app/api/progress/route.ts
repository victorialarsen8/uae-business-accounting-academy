import { connection } from "next/server";
import { readSession } from "@/lib/auth/http";
import { rpc } from "@/lib/data/rpc";
import { sanitizeAcademyData } from "@/lib/progress/sync";

export async function GET() {
  await connection();
  const user = await readSession();
  if (!user) return Response.json({ record: null });
  const result = await rpc<{ progress: { dataJson: string; imported: number } | null }>("getProgress", { userId: user.id });
  if (!result?.progress) return Response.json({ record: null });
  return Response.json({
    record: {
      data: sanitizeAcademyData(JSON.parse(result.progress.dataJson)),
      imported: Boolean(result.progress.imported),
    },
  });
}

export async function PUT(request: Request) {
  const user = await readSession();
  if (!user) return Response.json({ ok: false }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { data?: unknown };
  const data = sanitizeAcademyData(body.data);
  const raw = JSON.stringify(data);
  if (raw.length > 400000) return Response.json({ ok: false, message: "That progress file is too large." }, { status: 413 });
  const saved = await rpc("saveProgress", { userId: user.id, dataJson: raw, updatedAt: new Date().toISOString(), imported: true });
  return Response.json({ ok: Boolean(saved), data });
}
