import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminPage from "@/app/admin/page";

const { getAdminAccess, redirect } = vi.hoisted(() => ({
  getAdminAccess: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));

vi.mock("@/lib/admin/access", () => ({ getAdminAccess }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/components/admin/student-dashboard", () => ({
  default: () => <p>painel de alunos</p>,
}));

afterEach(cleanup);

describe("AdminPage", () => {
  it.each([
    ["unauthenticated", "/login?next=%2Fadmin"],
    ["forbidden", "/workspace"],
  ])("redireciona quando o acesso e %s", async (status, path) => {
    getAdminAccess.mockResolvedValue({ status });

    await expect(AdminPage()).rejects.toThrow(`redirect:${path}`);
  });

  it("mostra o painel para administradores", async () => {
    getAdminAccess.mockResolvedValue({ status: "granted" });

    render(await AdminPage());

    expect(screen.getByText("painel de alunos")).toBeInTheDocument();
  });
});
