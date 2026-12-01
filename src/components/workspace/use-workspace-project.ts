"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { serialization, type Workspace } from "blockly";
import { projectsClient } from "@/lib/projects/client";
import type { ProjectDocument } from "@/lib/projects/types";

export function useWorkspaceProject(
  project: ProjectDocument | undefined,
  generate: (workspace: Workspace) => string,
) {
  const workspace = useRef<Workspace | null>(null);
  const baseline = useRef("");
  const projectId = useRef(project?.id);
  const busy = useRef(false);
  const mounted = useRef(true);
  const [title, setTitle] = useState(project?.title ?? "");
  const [ready, setReady] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const attach = useCallback(
    (canvas: Workspace) => {
      try {
        if (project) serialization.workspaces.load(project.workspace_state, canvas);
        canvas.clearUndo();
        baseline.current = JSON.stringify(serialization.workspaces.save(canvas));
        workspace.current = canvas;
        setReady(true);
        setDirty(false);
        return true;
      } catch {
        workspace.current = null;
        setReady(false);
        setLoadError(
          new Error(
            "Não foi possível restaurar os blocos deste projeto. O projeto salvo foi preservado. Reabra-o para tentar novamente.",
          ),
        );
        return false;
      }
    },
    [project],
  );

  const changed = useCallback((canvas: Workspace) => {
    if (workspace.current !== canvas) return false;
    setDirty(JSON.stringify(serialization.workspaces.save(canvas)) !== baseline.current);
    return true;
  }, []);

  async function save(nextTitle: string) {
    const canvas = workspace.current;
    if (!canvas || busy.current)
      throw new Error("Aguarde o carregamento dos blocos antes de salvar.");
    busy.current = true;
    try {
      const state = serialization.workspaces.save(canvas);
      const snapshot = JSON.stringify(state);
      const payload = {
        title: nextTitle,
        workspace_state: state,
        generated_code: generate(canvas),
      };
      const existingId = projectId.current;
      const result = existingId
        ? await projectsClient.update(existingId, payload)
        : await projectsClient.create(payload);
      projectId.current = result.id;
      baseline.current = snapshot;
      if (!mounted.current) return;
      setTitle(nextTitle);
      setSaved(true);
      setDirty(JSON.stringify(serialization.workspaces.save(canvas)) !== snapshot);
      // Preserve the current canvas, including edits made during the request.
      if (!existingId) window.history.replaceState(null, "", `/workspace/${result.id}`);
    } finally {
      busy.current = false;
    }
  }

  return {
    title,
    ready,
    dirty,
    saved,
    loadError,
    attach,
    changed,
    save,
    hasProject: !!projectId.current,
  };
}
