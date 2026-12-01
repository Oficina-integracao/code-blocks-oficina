"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import ProjectFeedback from "@/components/projects/project-feedback";
import { projectsClient } from "@/lib/projects/client";
import type { ProjectDocument } from "@/lib/projects/types";
import WorkspaceEditor from "./workspace-editor";

export default function SavedWorkspaceProject({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<ProjectDocument | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setProject(null);
    setError(null);
    projectsClient
      .get(projectId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setProject(value);
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [projectId, attempt]);

  if (error)
    return (
      <div className="space-y-4">
        <ProjectFeedback error={error} returnTo={`/workspace/${projectId}`} />
        <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>
          Tentar novamente
        </Button>
        <Link href="/projects" className="ml-4 font-semibold text-arduino-dark underline">
          Voltar aos projetos
        </Link>
      </div>
    );
  if (!project || project.id !== projectId) return <p role="status">Carregando seu projeto…</p>;
  return <WorkspaceEditor key={project.id} project={project} />;
}
