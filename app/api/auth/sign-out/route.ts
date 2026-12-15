import { signOut } from "@/lib/auth/http";

export async function POST() {
  await signOut();
  return Response.json({ ok: true });
}
