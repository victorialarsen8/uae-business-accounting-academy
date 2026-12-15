import { signUp } from "@/lib/auth/http";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string; name?: string; password?: string };
  const result = await signUp({ email: body.email ?? "", name: body.name ?? "", password: body.password ?? "" }, request);
  if (!result.ok) return Response.json({ ok: false, message: result.message }, { status: result.status });
  return Response.json({ ok: true, user: result.user });
}
