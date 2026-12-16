import { connection } from "next/server";
import { learnersToCsv } from "@/lib/admin/report";
import { loadAdminReport } from "@/lib/admin/load";

export const instant = false;

export async function GET() {
  await connection();
  const report = await loadAdminReport();
  if (!report) return new Response(null, { status: 404 });
  return new Response(learnersToCsv(report.learners), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"admin-learners.csv\"",
      "Cache-Control": "no-store",
    },
  });
}
