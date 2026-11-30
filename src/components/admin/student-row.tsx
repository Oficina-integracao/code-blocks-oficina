import React from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StudentStatus } from "@/core/domain/entities/students";
import type { StudentResponse } from "@/lib/admin/types";

const STATUS: Record<StudentStatus, { label: string; variant: BadgeProps["variant"] }> = {
  ATIVO: { label: "Ativo", variant: "success" },
  PENDENTE: { label: "Pendente", variant: "warning" },
  NAO_AUTORIZADO: { label: "Não autorizado", variant: "danger" },
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

interface StudentRowProps {
  student: StudentResponse;
  onRemove: (student: StudentResponse) => void;
}

export default function StudentRow({ student, onRemove }: StudentRowProps) {
  const status = STATUS[student.status];
  return (
    <tr className="border-t border-slate-100">
      <td className="px-4 py-3 font-medium text-slate-900">{student.full_name || "Sem nome"}</td>
      <td className="px-4 py-3">{student.email}</td>
      <td className="px-4 py-3">
        <Badge variant={status.variant}>{status.label}</Badge>
      </td>
      <td className="px-4 py-3">{student.projects_count}</td>
      <td className="px-4 py-3">{formatDate(student.created_at)}</td>
      <td className="px-4 py-3 text-right">
        {student.status === "NAO_AUTORIZADO" ? null : (
          <Button
            variant="outline"
            size="sm"
            aria-label={`Remover ${student.email}`}
            onClick={() => onRemove(student)}
          >
            Remover
          </Button>
        )}
      </td>
    </tr>
  );
}
