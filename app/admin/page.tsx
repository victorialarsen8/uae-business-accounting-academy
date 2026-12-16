import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { loadAdminReport } from "@/lib/admin/load";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  await connection();
  const report = await loadAdminReport();
  if (!report) notFound();
  return <AdminDashboard report={report} />;
}
