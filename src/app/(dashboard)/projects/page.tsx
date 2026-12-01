import React from "react";
import type { Metadata } from "next";
import ProjectsDashboard from "@/components/projects/projects-dashboard";
import { requireProjectUser } from "@/lib/projects/require-user";

export const metadata: Metadata = { title: "Meus projetos | Code Blocks Arduino" };

export default async function ProjectsPage() {
  await requireProjectUser("/projects");
  return <ProjectsDashboard />;
}
