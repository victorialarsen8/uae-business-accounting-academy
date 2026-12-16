import { connection } from "next/server";
import { loadAdminReport } from "@/lib/admin/load";

export async function GET() {
  await connection();
  const report = await loadAdminReport();
  if (!report) return new Response(null, { status: 404 });
  return Response.json(report);
}
