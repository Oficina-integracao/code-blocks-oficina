import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StudentTable from "@/components/admin/student-table";
import type { StudentResponse } from "@/lib/admin/types";

afterEach(cleanup);

function student(overrides: Partial<StudentResponse>): StudentResponse {
  return {
    id: "1",
    email: "ana@utfpr.edu.br",
    full_name: "Ana",
    role: "ALUNO",
    status: "ATIVO",
    projects_count: 3,
    created_at: "2026-09-19T12:00:00Z",
    ...overrides,
  };
}

const students = [
  student({}),
  student({ id: "2", email: "bia@utfpr.edu.br", full_name: null, status: "PENDENTE" }),
  student({
    id: "3",
    email: "caio@utfpr.edu.br",
    full_name: "Caio",
    status: "NAO_AUTORIZADO",
  }),
];

describe("StudentTable", () => {
  it("exibe dados, status e quantidade de projetos", () => {
    render(<StudentTable students={[students[0]]} onRemove={vi.fn()} />);

    const row = screen.getByRole("row", { name: /Ana/ });
    expect(row).toHaveTextContent("ana@utfpr.edu.br");
    expect(row).toHaveTextContent("Ativo");
    expect(row).toHaveTextContent("3");
    expect(row).toHaveTextContent("19/09/2026");
  });

  it.each([
    ["bia", "bia@utfpr.edu.br"],
    ["CAIO", "caio@utfpr.edu.br"],
  ])("filtra por nome ou e-mail com a busca %s", (term, email) => {
    render(<StudentTable students={students} onRemove={vi.fn()} />);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: term } });

    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByText(email)).toBeInTheDocument();
  });

  it("avisa quando a busca nao encontra alunos", () => {
    render(<StudentTable students={students} onRemove={vi.fn()} />);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });

    expect(screen.getByText("Nenhum aluno encontrado.")).toBeInTheDocument();
  });

  it("aciona a remocao do aluno escolhido", () => {
    const onRemove = vi.fn();
    render(<StudentTable students={students} onRemove={onRemove} />);

    fireEvent.click(screen.getByRole("button", { name: "Remover bia@utfpr.edu.br" }));

    expect(onRemove).toHaveBeenCalledWith(students[1]);
  });

  it("nao oferece remocao para quem nao esta autorizado", () => {
    render(<StudentTable students={students} onRemove={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Remover caio@utfpr.edu.br" })).toBeNull();
    expect(screen.getByText("Não autorizado")).toBeInTheDocument();
  });
});
