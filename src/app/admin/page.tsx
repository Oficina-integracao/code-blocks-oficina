import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import StudentDashboard from "@/components/admin/student-dashboard";
import { getAdminAccess } from "@/lib/admin/access";

export const metadata: Metadata = { title: "Administração | Code Blocks Arduino" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const access = await getAdminAccess();
  if (access.status === "unauthenticated") redirect("/login?next=%2Fadmin");
  if (access.status === "forbidden") redirect("/workspace");
  return <StudentDashboard />;
}
