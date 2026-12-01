import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SavedWorkspaceProject from "@/components/workspace/saved-workspace-project";
import WorkspaceIntro from "@/components/workspace/workspace-intro";
import { requireProjectUser } from "@/lib/projects/require-user";
import { projectIdSchema } from "@/lib/projects/response-schemas";
import "../workspace.css";

export const metadata: Metadata = { title: "Meu projeto | Code Blocks Arduino" };

export default async function SavedWorkspacePage({ params }: { params: { id: string } }) {
  await requireProjectUser(`/workspace/${params.id}`);
  if (!projectIdSchema.safeParse(params.id).success) notFound();
  return (
    <main className="kid-workspace">
      <div className="playground-shell">
        <WorkspaceIntro />
        <SavedWorkspaceProject projectId={params.id} />
      </div>
    </main>
  );
}
