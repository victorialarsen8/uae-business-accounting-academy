import { connection } from "next/server";
import { readSession } from "@/lib/auth/http";
import { dataConfigured, rpc } from "@/lib/data/rpc";

export async function GET() {
  await connection();
  const user = await readSession();
  if (user) await rpc("touchActive", { userId: user.id, at: new Date().toISOString() });
  return Response.json({ user, accounts: dataConfigured() });
}
