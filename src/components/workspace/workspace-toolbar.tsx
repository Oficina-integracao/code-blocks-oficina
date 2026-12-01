"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FolderOpen, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import SaveProjectModal from "@/components/projects/save-project-modal";
import ProjectFeedback from "@/components/projects/project-feedback";

export interface WorkspaceToolbarProps {
  title: string;
  ready: boolean;
  dirty: boolean;
  saved: boolean;
  hasProject: boolean;
  loadError: Error | null;
  save: (title: string) => Promise<void>;
}

export default function WorkspaceToolbar(props: WorkspaceToolbarProps) {
  const [isOpen, setOpen] = useState(false);
  function confirmLeave(event: React.MouseEvent<HTMLAnchorElement>) {
    if (props.dirty && !window.confirm("Há alterações não salvas. Deseja sair sem salvar?"))
      event.preventDefault();
  }
  const status = !props.ready
    ? "Preparando os blocos…"
    : props.dirty
      ? "Alterações não salvas"
      : props.saved
        ? "Projeto salvo."
        : props.hasProject
          ? "Tudo salvo"
          : "Salve para continuar depois";

  return (
    <>
      <section
        aria-label="Ferramentas do projeto"
        className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="break-words font-bold text-slate-900">
              {props.title || "Projeto sem nome"}
            </p>
            <p role="status" className="mt-1 text-sm text-slate-500">
              {status}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/projects"
              onClick={confirmLeave}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-arduino-dark hover:bg-arduino-light"
            >
              <FolderOpen size={17} aria-hidden="true" /> Meus projetos
            </Link>
            {props.hasProject && (
              <Button variant="outline" disabled={!props.ready} onClick={() => setOpen(true)}>
                Renomear
              </Button>
            )}
            <Button disabled={!props.ready} onClick={() => setOpen(true)}>
              <Save size={16} className="mr-2" aria-hidden="true" />
              Salvar
            </Button>
          </div>
        </div>
        {props.loadError && (
          <div className="mt-4">
            <ProjectFeedback error={props.loadError} />
          </div>
        )}
      </section>
      <SaveProjectModal
        isOpen={isOpen}
        initialTitle={props.title}
        onClose={() => setOpen(false)}
        onSave={props.save}
      />
    </>
  );
}
