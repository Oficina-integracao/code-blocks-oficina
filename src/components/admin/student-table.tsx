"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import type { StudentResponse } from "@/lib/admin/types";
import StudentRow from "./student-row";

const COLUMNS = ["Nome", "E-mail", "Status", "Projetos", "Cadastro", "Ações"];

function filterStudents(students: StudentResponse[], search: string) {
  const term = search.trim().toLowerCase();
  return students.filter((student) =>
    `${student.full_name ?? ""} ${student.email}`.toLowerCase().includes(term),
  );
}

interface StudentTableProps {
  students: StudentResponse[];
  onRemove: (student: StudentResponse) => void;
}

export default function StudentTable({ students, onRemove }: StudentTableProps) {
  const [search, setSearch] = useState("");
  const visible = filterStudents(students, search);

  return (
    <div className="space-y-3">
      <Input
        type="search"
        label="Buscar por nome ou e-mail"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm text-slate-700">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} scope="col" className="px-4 py-3">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((student) => (
              <StudentRow key={student.id} student={student} onRemove={onRemove} />
            ))}
          </tbody>
        </table>
      </div>
      {visible.length === 0 ? <p className="text-sm">Nenhum aluno encontrado.</p> : null}
    </div>
  );
}
