"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { ProjectSummary } from "@/lib/projects/types";
import ProjectFeedback from "./project-feedback";

export default function DeleteProjectModal({
  project,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  project: ProjectSummary | null;
  pending: boolean;
  error: Error | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal isOpen={!!project} isBusy={pending} onClose={onClose} title="Excluir projeto?">
      <div className="space-y-5">
        <p className="break-words text-sm text-slate-700">
          O projeto <strong>{project?.title}</strong> será excluído permanentemente. Esta ação não
          pode ser desfeita.
        </p>
        {error && <ProjectFeedback error={error} />}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" isLoading={pending} onClick={onConfirm}>
            Excluir projeto
          </Button>
        </div>
      </div>
    </Modal>
  );
}
