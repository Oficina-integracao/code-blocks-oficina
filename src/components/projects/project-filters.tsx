import React from "react";
import { Input } from "@/components/ui/input";

export default function ProjectFilters({
  query,
  sort,
  onQuery,
  onSort,
}: {
  query: string;
  sort: string;
  onQuery: (value: string) => void;
  onSort: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <Input
        label="Buscar projetos"
        type="search"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      <label className="shrink-0 text-xs font-semibold text-slate-700">
        Ordenar projetos
        <select
          className="mt-1 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          value={sort}
          onChange={(event) => onSort(event.target.value)}
        >
          <option value="updated">Atualizados recentemente</option>
          <option value="title">Nome (A–Z)</option>
        </select>
      </label>
    </div>
  );
}
