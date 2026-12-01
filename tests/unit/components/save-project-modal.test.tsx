import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SaveProjectModal from "@/components/projects/save-project-modal";

afterEach(cleanup);

describe("Save project dialog (#32)", () => {
  it("does not render while closed", () => {
    render(<SaveProjectModal isOpen={false} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each(["   ", "a".repeat(101)])("rejects invalid titles without submitting", async (title) => {
    const save = vi.fn();
    render(<SaveProjectModal isOpen onClose={vi.fn()} onSave={save} />);
    fireEvent.change(screen.getByLabelText("Nome do projeto"), { target: { value: title } });
    fireEvent.submit(screen.getByRole("button", { name: "Salvar projeto" }).closest("form")!);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("submits a trimmed title and closes only after successful saving", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const close = vi.fn();
    render(<SaveProjectModal isOpen initialTitle="  Robô  " onClose={close} onSave={save} />);
    expect(screen.getByLabelText("Nome do projeto")).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Salvar projeto" }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(save).toHaveBeenCalledWith("Robô");
  });

  it("prevents duplicate submissions and closing while the request is pending", async () => {
    let finish!: () => void;
    const save = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const close = vi.fn();
    render(<SaveProjectModal isOpen initialTitle="Robô" onClose={close} onSave={save} />);
    const submit = screen.getByRole("button", { name: "Salvar projeto" });
    fireEvent.click(submit);
    fireEvent.click(submit);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(close).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledOnce();
    await act(async () => finish());
    expect(close).toHaveBeenCalledOnce();
  });

  it("preserves the title and allows retry after a failed request", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("Não foi possível salvar o projeto."));
    const close = vi.fn();
    render(<SaveProjectModal isOpen initialTitle="Meu robô" onClose={close} onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar projeto" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar");
    expect(screen.getByLabelText("Nome do projeto")).toHaveValue("Meu robô");
    expect(close).not.toHaveBeenCalled();
    save.mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole("button", { name: "Salvar projeto" }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
  });

  it("resets the title and old errors each time the dialog reopens", async () => {
    const props = { onClose: vi.fn(), onSave: vi.fn(), initialTitle: "Salvo" };
    const { rerender } = render(<SaveProjectModal {...props} isOpen />);
    fireEvent.change(screen.getByLabelText("Nome do projeto"), { target: { value: "" } });
    fireEvent.submit(screen.getByRole("button", { name: "Salvar projeto" }).closest("form")!);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    rerender(<SaveProjectModal {...props} isOpen={false} />);
    rerender(<SaveProjectModal {...props} isOpen />);
    expect(screen.getByLabelText("Nome do projeto")).toHaveValue("Salvo");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
