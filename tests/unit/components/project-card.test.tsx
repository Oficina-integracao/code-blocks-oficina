import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProjectCard from "@/components/projects/project-card";
import { projectSummary } from "../../helpers/projects";

afterEach(cleanup);

describe("Project card (#32)", () => {
  it("links to the project workspace and displays its title and modification date", () => {
    render(<ProjectCard project={projectSummary} onDelete={vi.fn()} />);
    expect(screen.getByRole("link", { name: /Meu primeiro algoritmo/ })).toHaveAttribute(
      "href", `/workspace/${projectSummary.id}`,
    );
    expect(screen.getByText(/Atualizado/).querySelector("time")).toHaveAttribute(
      "dateTime", projectSummary.updated_at,
    );
  });

  it("requests deletion without following the workspace link", () => {
    const remove = vi.fn();
    render(<ProjectCard project={projectSummary} onDelete={remove} />);
    fireEvent.click(screen.getByRole("button", { name: /Excluir Meu primeiro algoritmo/ }));
    expect(remove).toHaveBeenCalledWith(projectSummary);
  });

  it("renders project names as text", () => {
    const { container } = render(
      <ProjectCard project={{ ...projectSummary, title: '<img src=x onerror="alert(1)">' }} onDelete={vi.fn()} />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("heading")).toHaveTextContent("<img");
  });
});
