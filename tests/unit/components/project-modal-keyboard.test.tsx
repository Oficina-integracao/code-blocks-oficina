import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Modal } from "@/components/ui/modal";

afterEach(cleanup);

describe("Project dialog keyboard accessibility (#32)", () => {
  it("wraps keyboard focus within the dialog and restores focus and page scroll on close", () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    const overflow = document.body.style.overflow;
    const { rerender } = render(<Modal isOpen title="Confirmar" onClose={vi.fn()}><button>Última ação</button></Modal>);
    const first = screen.getByRole("button", { name: "Fechar" });
    const last = screen.getByRole("button", { name: "Última ação" });
    expect(first).toHaveFocus();
    last.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
    rerender(<Modal isOpen={false} title="Confirmar" onClose={vi.fn()}><button>Última ação</button></Modal>);
    expect(outside).toHaveFocus();
    expect(document.body.style.overflow).toBe(overflow);
    outside.remove();
  });

  it("allows cancelling with Escape while no operation is pending", () => {
    const close = vi.fn();
    render(<Modal isOpen title="Confirmar" onClose={close}>Projeto</Modal>);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(close).toHaveBeenCalledOnce();
  });
});
