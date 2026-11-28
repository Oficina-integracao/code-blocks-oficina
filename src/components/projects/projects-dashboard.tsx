"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProjectCard from "./project-card";
import DeleteProjectModal from "./delete-project-modal";
import ProjectFeedback from "./project-feedback";
import { useProjects } from "./use-projects";

export default function ProjectsDashboard() {
  const data = useProjects();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");
  const filtered = data.projects.filter((project) => project.title.toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR")))
    .sort((a, b) => sort === "title" ? a.title.localeCompare(b.title, "pt-BR") : Date.parse(b.updated_at) - Date.parse(a.updated_at));

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-slate-900">Meus projetos</h1>
          <p className="mt-2 text-slate-600">Suas ideias em blocos, prontas para continuar.</p></div>
        <Link href="/workspace" className="inline-flex items-center gap-2 rounded-xl bg-arduino-dark px-5 py-3 font-semibold text-white hover:bg-teal-800">
          <Plus size={18} aria-hidden="true" /> Novo projeto
        </Link>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <Input label="Buscar projetos" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        <label className="shrink-0 text-xs font-semibold text-slate-700">Ordenar projetos
          <select className="mt-1 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="updated">Atualizados recentemente</option><option value="title">Nome (A–Z)</option>
          </select>
        </label>
      </div>
      {data.loading && <p role="status" className="text-slate-600">Carregando seus projetos…</p>}
      {data.error && <div className="space-y-3"><ProjectFeedback error={data.error} />
        <Button variant="outline" onClick={data.reload}>Tentar novamente</Button></div>}
      {!data.loading && !data.error && (data.projects.length === 0 ? (
        <p className="rounded-2xl bg-arduino-light p-8 text-center text-arduino-dark">Você ainda não tem projetos salvos.</p>
      ) : <>
        <p role="status" className="text-sm text-slate-500">{filtered.length} {filtered.length === 1 ? "projeto" : "projetos"}</p>
        {filtered.length === 0 && <p>Nenhum projeto corresponde à busca.</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => <ProjectCard key={project.id} project={project} onDelete={data.select} />)}
        </div>
      </>)}
      <DeleteProjectModal project={data.selected} pending={data.deleting} error={data.deleteError} onClose={data.close} onConfirm={data.remove} />
    </main>
  );
}
