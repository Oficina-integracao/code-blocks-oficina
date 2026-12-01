import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProjectsDashboard from "@/components/projects/projects-dashboard";
import { projectSummary } from "../../helpers/projects";

const fetcher = vi.fn();
const second = { ...projectSummary, id: "7b03b865-9118-406a-a63e-f14d18725903", title: "Zebra", updated_at: "2026-10-03T14:30:00Z" };
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
beforeEach(() => { vi.stubGlobal("fetch", fetcher); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); fetcher.mockReset(); });

describe("Student projects dashboard (#33)", () => {
  it("loads projects, sorts by latest update and filters by title", async () => {
    fetcher.mockResolvedValue(response({ projects: [projectSummary, second] }));
    render(<ProjectsDashboard />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
    await screen.findByText("Zebra");
    expect(screen.getAllByRole("article")[0]).toHaveTextContent("Zebra");
    fireEvent.change(screen.getByLabelText("Buscar projetos"), { target: { value: "PRIMEIRO" } });
    expect(screen.queryByText("Zebra")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Buscar projetos"), { target: { value: "não existe" } });
    expect(screen.getByText("Nenhum projeto corresponde à busca.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Novo projeto" })).toHaveAttribute("href", "/workspace");
  });

  it("supports alphabetical sorting", async () => {
    fetcher.mockResolvedValue(response({ projects: [second, projectSummary] }));
    render(<ProjectsDashboard />);
    await screen.findByText("Zebra");
    fireEvent.change(screen.getByLabelText("Ordenar projetos"), { target: { value: "title" } });
    expect(screen.getAllByRole("article")[0]).toHaveTextContent(projectSummary.title);
  });

  it("shows an invitation to create the first project", async () => {
    fetcher.mockResolvedValue(response({ projects: [] }));
    render(<ProjectsDashboard />);
    expect(await screen.findByText("Você ainda não tem projetos salvos.")).toBeInTheDocument();
  });

  it("requires confirmation before deleting and updates the list only after success", async () => {
    fetcher.mockResolvedValueOnce(response({ projects: [projectSummary] }));
    render(<ProjectsDashboard />);
    await screen.findByText(projectSummary.title);
    fireEvent.click(screen.getByRole("button", { name: `Excluir ${projectSummary.title}` }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: `Excluir ${projectSummary.title}` }));
    fetcher.mockResolvedValueOnce(response({ success: true }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir projeto" }));
    await waitFor(() => expect(screen.queryByRole("article")).not.toBeInTheDocument());
    expect(fetcher).toHaveBeenLastCalledWith(`/api/projects/${projectSummary.id}`, expect.objectContaining({ method: "DELETE" }));
  });

  it("keeps the project on screen when deletion fails and allows retry", async () => {
    fetcher.mockResolvedValueOnce(response({ projects: [projectSummary] }));
    render(<ProjectsDashboard />);
    await screen.findByText(projectSummary.title);
    fireEvent.click(screen.getByRole("button", { name: `Excluir ${projectSummary.title}` }));
    fetcher.mockResolvedValueOnce(response({ error: "private details" }, 500));
    fireEvent.click(screen.getByRole("button", { name: "Excluir projeto" }));
    expect(await screen.findByRole("alert")).not.toHaveTextContent("private details");
    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("offers retry after loading fails instead of showing an empty dashboard", async () => {
    fetcher.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<ProjectsDashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível");
    expect(screen.queryByText("Você ainda não tem projetos salvos.")).not.toBeInTheDocument();
    fetcher.mockResolvedValueOnce(response({ projects: [projectSummary] }));
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText(projectSummary.title)).toBeInTheDocument();
  });

  it("shows a login link when the session expires", async () => {
    fetcher.mockResolvedValue(response({ error: "Unauthorized" }, 401));
    render(<ProjectsDashboard />);
    expect(await screen.findByRole("link", { name: /Entrar/ })).toHaveAttribute("href", "/login?next=%2Fprojects");
  });
});
