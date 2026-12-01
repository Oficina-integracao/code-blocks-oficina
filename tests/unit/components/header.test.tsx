import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/layout/header";
import type { Viewer } from "@/lib/session/viewer";

const { pathname, push, refresh, signOut } = vi.hoisted(() => ({
  pathname: { current: "/" },
  push: vi.fn(),
  refresh: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
  useRouter: () => ({ push, refresh }),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signOut } }) }));

const student: Viewer = { email: "aluno@example.invalid", name: "Ana Aluna", role: "ALUNO" };
const admin: Viewer = { email: "prof@example.invalid", name: null, role: "ADMIN" };

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  pathname.current = "/";
});

describe("Header", () => {
  it("identifies the project and provides the main navigation destinations", () => {
    render(<Header viewer={null} />);

    expect(screen.getByRole("link", { name: /Code Blocks Arduino/ })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Acessar Workspace" })).toHaveAttribute(
      "href",
      "/workspace",
    );
  });

  it("opens and closes the mobile navigation using its toggle", () => {
    render(<Header viewer={null} />);
    const toggle = screen.getByRole("button", { name: "Abrir menu" });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Fechar menu");
    expect(screen.getByRole("navigation", { name: "Navegação principal" })).toHaveAttribute(
      "id",
      toggle.getAttribute("aria-controls"),
    );
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on Escape and returns keyboard focus to the toggle", () => {
    render(<Header viewer={null} />);
    const toggle = screen.getByRole("button", { name: "Abrir menu" });
    fireEvent.click(toggle);
    const home = screen.getByRole("link", { name: "Início" });
    home.focus();

    fireEvent.keyDown(home, { key: "Escape" });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("closes the mobile navigation when a destination is selected", () => {
    render(<Header viewer={null} />);
    const toggle = screen.getByRole("button", { name: "Abrir menu" });
    fireEvent.click(toggle);

    fireEvent.click(screen.getByRole("link", { name: "Início" }));

    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Header por papel", () => {
  it("mostra ao visitante apenas a navegacao publica", () => {
    render(<Header viewer={null} />);

    expect(screen.queryByRole("link", { name: "Meus projetos" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Gestão de alunos" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Conta de/ })).not.toBeInTheDocument();
  });

  it("mostra os projetos ao aluno, sem o painel administrativo", () => {
    render(<Header viewer={student} />);

    expect(screen.getByRole("link", { name: "Meus projetos" })).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.queryByRole("link", { name: "Gestão de alunos" })).not.toBeInTheDocument();
  });

  it("mostra a gestao de alunos ao administrador", () => {
    pathname.current = "/admin";
    render(<Header viewer={admin} />);

    const link = screen.getByRole("link", { name: "Gestão de alunos" });
    expect(link).toHaveAttribute("href", "/admin");
    expect(link).toHaveAttribute("aria-current", "page");
  });
});

describe("Menu de perfil", () => {
  it("mostra nome, e-mail e papel de quem esta logado", () => {
    render(<Header viewer={student} />);
    const trigger = screen.getByRole("button", { name: "Conta de Ana Aluna" });

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("aluno@example.invalid")).toBeVisible();
    expect(screen.getByText("Aluno")).toBeVisible();
  });

  it("usa o e-mail quando o perfil nao tem nome", () => {
    render(<Header viewer={admin} />);
    fireEvent.click(screen.getByRole("button", { name: "Conta de prof@example.invalid" }));

    expect(screen.getByText("Administrador")).toBeVisible();
  });

  it("fecha com Escape e devolve o foco ao botao da conta", () => {
    render(<Header viewer={student} />);
    const trigger = screen.getByRole("button", { name: "Conta de Ana Aluna" });
    fireEvent.click(trigger);

    fireEvent.keyDown(screen.getByRole("button", { name: "Sair" }), { key: "Escape" });

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("fecha quando o foco sai do menu, mas nao ao navegar dentro dele", () => {
    render(<Header viewer={student} />);
    const trigger = screen.getByRole("button", { name: "Conta de Ana Aluna" });
    fireEvent.click(trigger);
    const signOutButton = screen.getByRole("button", { name: "Sair" });

    fireEvent.blur(trigger, { relatedTarget: signOutButton });
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.blur(signOutButton, { relatedTarget: screen.getByRole("link", { name: "Início" }) });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("encerra a sessao e volta para o inicio", async () => {
    render(<Header viewer={student} />);
    fireEvent.click(screen.getByRole("button", { name: "Conta de Ana Aluna" }));

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(signOut).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/");
  });
});
