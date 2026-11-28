"use client";

import React from "react";
import Link from "next/link";
import { Blocks, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProjectSummary } from "@/lib/projects/types";

export default function ProjectCard({
  project,
  onDelete,
}: {
  project: ProjectSummary;
  onDelete: (project: ProjectSummary) => void;
}) {
  const updated = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(project.updated_at));

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <Link
        href={`/workspace/${project.id}`}
        className="group flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500"
      >
        <div className="flex h-32 items-center justify-center bg-arduino-light text-arduino-dark group-hover:bg-teal-100">
          <Blocks size={48} aria-hidden="true" />
        </div>
        <div className="space-y-2 p-5">
          <h2 className="break-words text-lg font-bold text-slate-900">{project.title}</h2>
          <p className="text-sm text-slate-500">
            Atualizado em <time dateTime={project.updated_at}>{updated}</time>
          </p>
        </div>
      </Link>
      <div className="border-t border-slate-100 px-5 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(project)}
          aria-label={`Excluir ${project.title}`}
        >
          <Trash2 size={16} className="mr-2" aria-hidden="true" /> Excluir
        </Button>
      </div>
    </article>
  );
}
