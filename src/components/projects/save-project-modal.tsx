"use client";

import React, { useEffect, useRef, useState } from "react";
import { isValidProjectTitle } from "@/core/domain/entities/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import ProjectFeedback from "./project-feedback";

interface SaveProjectModalProps {
  isOpen: boolean;
  initialTitle?: string;
  onClose: () => void;
  onSave: (title: string) => Promise<void>;
}

export default function SaveProjectModal({
  isOpen,
  initialTitle = "",
  onClose,
  onSave,
}: SaveProjectModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState<Error | null>(null);
  const [pending, setPending] = useState(false);
  const saving = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setError(null);
    }
  }, [isOpen, initialTitle]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving.current) return;
    if (!isValidProjectTitle(title)) {
      setError(
        new Error("O nome deve ter entre 1 e 100 caracteres, sem contar espaços nas pontas."),
      );
      return;
    }
    saving.current = true;
    setPending(true);
    setError(null);
    try {
      await onSave(title.trim());
      onClose();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure : new Error("Não foi possível salvar o projeto."),
      );
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isBusy={pending} title="Salvar projeto">
      <form onSubmit={submit} noValidate className="space-y-5">
        <Input
          label="Nome do projeto"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={pending}
          maxLength={100}
          aria-invalid={!!error}
        />
        {error && <ProjectFeedback error={error} returnTo="/workspace" />}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" isLoading={pending}>
            Salvar projeto
          </Button>
        </div>
      </form>
    </Modal>
  );
}
