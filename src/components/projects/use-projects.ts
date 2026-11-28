"use client";

import { useEffect, useRef, useState } from "react";
import { projectsClient } from "@/lib/projects/client";
import type { ProjectSummary } from "@/lib/projects/types";

export function useProjects() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<ProjectSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<Error | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    projectsClient
      .list(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setProjects(items);
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);

  function select(project: ProjectSummary) {
    setDeleteError(null);
    setSelected(project);
  }
  function close() {
    if (!busy.current) setSelected(null);
  }
  async function remove() {
    if (!selected || busy.current) return;
    busy.current = true;
    setDeleting(true);
    setDeleteError(null);
    try {
      await projectsClient.remove(selected.id);
      setProjects((items) => items.filter((project) => project.id !== selected.id));
      setSelected(null);
    } catch (failure) {
      setDeleteError(failure as Error);
    } finally {
      busy.current = false;
      setDeleting(false);
    }
  }

  return {
    projects,
    loading,
    error,
    reload: () => setRetry((value) => value + 1),
    selected,
    deleting,
    deleteError,
    select,
    close,
    remove,
  };
}
