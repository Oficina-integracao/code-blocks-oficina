"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { StudentResponse } from "@/lib/admin/types";
import { useSubmit } from "./use-submit";

interface RemoveStudentModalProps {
  student: StudentResponse;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

export default function RemoveStudentModal(props: RemoveStudentModalProps) {
  const { student, onClose, onConfirm } = props;
  const { error, isBusy, run, close } = useSubmit(onClose);

  return (
    <Modal isOpen title="Remover aluno" onClose={close}>
      <div className="space-y-4 text-sm text-slate-700">
        <p>
          Remover a autorização de <strong>{student.email}</strong>? Os projetos do aluno são
          mantidos.
        </p>
        {error ? (
          <p role="alert" className="font-medium text-red-600">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={isBusy} onClick={close}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            isLoading={isBusy}
            onClick={() => run(() => onConfirm(student.id))}
          >
            Confirmar remoção
          </Button>
        </div>
      </div>
    </Modal>
  );
}
