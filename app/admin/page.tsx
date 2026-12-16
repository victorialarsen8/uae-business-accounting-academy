import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { loadAdminReport } from "@/lib/admin/load";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Checking the admin account…</p>}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  await connection();
  const report = await loadAdminReport();
  if (!report) notFound();
  return <AdminDashboard report={report} />;
}
