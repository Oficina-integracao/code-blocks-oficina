import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StudentDashboard from "@/components/admin/student-dashboard";

const ana = {
  id: "2e0fd291-a67b-40fa-8dc4-bb5013063f11",
  email: "ana@utfpr.edu.br",
  full_name: "Ana",
  role: "ALUNO",
  status: "ATIVO",
  projects_count: 1,
  created_at: "2026-09-19T12:00:00Z",
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function stubFetch(...responses: Response[]) {
  const fetchMock = vi.fn();
  responses.forEach((response) => fetchMock.mockResolvedValueOnce(response));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("StudentDashboard", () => {
  it("carrega e exibe os alunos", async () => {
    stubFetch(reply({ students: [ana] }));

    render(<StudentDashboard />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando alunos");
    expect(await screen.findByText("ana@utfpr.edu.br")).toBeInTheDocument();
  });

  it.each([
    [401, "Sua sessão expirou."],
    [403, "Você não tem permissão de administrador."],
    [500, "Não foi possível concluir a operação."],
  ])("explica o erro %s e permite tentar novamente", async (status, message) => {
    stubFetch(reply({ error: "x" }, status), reply({ students: [ana] }));
    render(<StudentDashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByText("ana@utfpr.edu.br")).toBeInTheDocument();
  });

  it("autoriza um aluno e recarrega a lista", async () => {
    const fetchMock = stubFetch(
      reply({ students: [] }),
      reply({ id: "x" }, 201),
      reply({ students: [ana] }),
    );
    render(<StudentDashboard />);
    await screen.findByText("Nenhum aluno encontrado.");

    fireEvent.click(screen.getByRole("button", { name: "Autorizar aluno" }));
    fireEvent.change(screen.getByLabelText("E-mail do aluno"), { target: { value: ana.email } });
    fireEvent.click(screen.getByRole("button", { name: "Autorizar" }));

    expect(await screen.findByText(ana.email)).toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe("/api/admin/students");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "POST" });
  });

  it("remove somente depois da confirmacao", async () => {
    const fetchMock = stubFetch(
      reply({ students: [ana] }),
      reply({ success: true }),
      reply({ students: [] }),
    );
    render(<StudentDashboard />);

    fireEvent.click(await screen.findByRole("button", { name: `Remover ${ana.email}` }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar remoção" }));

    expect(await screen.findByText("Nenhum aluno encontrado.")).toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe(`/api/admin/students/${ana.id}`);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "DELETE" });
  });

  it("cancela a remocao sem chamar a API", async () => {
    const fetchMock = stubFetch(reply({ students: [ana] }));
    render(<StudentDashboard />);

    fireEvent.click(await screen.findByRole("button", { name: `Remover ${ana.email}` }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("mantem o dialogo aberto quando a remocao falha", async () => {
    stubFetch(reply({ students: [ana] }), reply({ error: "x" }, 404));
    render(<StudentDashboard />);

    fireEvent.click(await screen.findByRole("button", { name: `Remover ${ana.email}` }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar remoção" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Aluno não encontrado.");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
