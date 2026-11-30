"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import type { StudentResponse } from "@/lib/admin/types";
import AddStudentModal from "./add-student-modal";
import RemoveStudentModal from "./remove-student-modal";
import StudentTable from "./student-table";
import { useStudents } from "./use-students";

type StudentsState = ReturnType<typeof useStudents>;

function StudentList(props: StudentsState & { onRemove: (student: StudentResponse) => void }) {
  if (props.isLoading) return <p role="status">Carregando alunos...</p>;
  if (!props.error) return <StudentTable students={props.students} onRemove={props.onRemove} />;
  return (
    <div className="space-y-3">
      <p role="alert" className="text-sm font-medium text-red-600">
        {props.error}
      </p>
      <Button variant="outline" onClick={props.reload}>
        Tentar novamente
      </Button>
    </div>
  );
}

export default function StudentDashboard() {
  const state = useStudents();
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<StudentResponse | null>(null);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Gestão de alunos</h1>
        <Button onClick={() => setIsAdding(true)}>Autorizar aluno</Button>
      </div>
      <StudentList {...state} onRemove={setRemoving} />
      {isAdding ? (
        <AddStudentModal onClose={() => setIsAdding(false)} onSubmit={state.authorize} />
      ) : null}
      {removing ? (
        <RemoveStudentModal
          student={removing}
          onClose={() => setRemoving(null)}
          onConfirm={state.revoke}
        />
      ) : null}
    </main>
  );
}
