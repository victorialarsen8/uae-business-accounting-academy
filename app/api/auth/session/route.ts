import { connection } from "next/server";
import { readSession } from "@/lib/auth/http";
import { dataConfigured } from "@/lib/data/rpc";

export async function GET() {
  await connection();
  const user = await readSession();
  return Response.json({ user, accounts: dataConfigured() });
}
