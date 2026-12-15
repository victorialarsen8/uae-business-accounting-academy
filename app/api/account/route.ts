import { readSession, signOut } from "@/lib/auth/http";
import { rpc } from "@/lib/data/rpc";

export async function PATCH(request: Request) {
  const user = await readSession();
  if (!user) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { name?: string };
  const name = (body.name ?? "").trim().slice(0, 80);
  if (!name) return Response.json({ ok: false, message: "Enter a name." }, { status: 400 });
  const saved = await rpc("updateUserName", { id: user.id, name });
  if (!saved) return Response.json({ ok: false, message: "The account store did not respond." }, { status: 200 });
  return Response.json({ ok: true, user: { ...user, name } });
}

export async function DELETE() {
  const user = await readSession();
  if (!user) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  await rpc("deleteUser", { id: user.id });
  await signOut();
  return Response.json({ ok: true });
}
