import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AddStudentModal from "@/components/admin/add-student-modal";

afterEach(cleanup);

function setup(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn();
  render(<AddStudentModal onClose={onClose} onSubmit={onSubmit} />);
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = () => fireEvent.click(screen.getByRole("button", { name: "Autorizar" }));
  return { onClose, onSubmit, fill, submit };
}

describe("AddStudentModal", () => {
  it("envia os dados normalizados e fecha", async () => {
    const { onClose, onSubmit, fill, submit } = setup();
    fill("E-mail do aluno", " Novo@UTFPR.edu.br ");
    fill("Nome (opcional)", " Novo Aluno ");

    submit();

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith({
      email: "novo@utfpr.edu.br",
      full_name: "Novo Aluno",
    });
  });

  it("valida o e-mail antes de enviar", () => {
    const { onSubmit, fill, submit } = setup();
    fill("E-mail do aluno", "sem-arroba");

    submit();

    expect(screen.getByRole("alert")).toHaveTextContent("Formato de e-mail inválido.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("mostra a falha, preserva o formulario e permite tentar de novo", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Este e-mail já está autorizado."));
    const { onClose, fill, submit } = setup(onSubmit);
    fill("E-mail do aluno", "ana@utfpr.edu.br");

    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("já está autorizado");
    expect(screen.getByLabelText("E-mail do aluno")).toHaveValue("ana@utfpr.edu.br");
    expect(screen.getByRole("button", { name: "Autorizar" })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("bloqueia envio duplicado e fechamento enquanto salva", () => {
    const onSubmit = vi.fn(() => new Promise<void>(() => {}));
    const { onClose, fill, submit } = setup(onSubmit);
    fill("E-mail do aluno", "ana@utfpr.edu.br");

    submit();
    submit();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});
