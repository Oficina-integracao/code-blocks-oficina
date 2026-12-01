import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProjectsPage from "@/app/(dashboard)/projects/page";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser } }) }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/components/projects/projects-dashboard", () => ({ default: () => <p>Painel autenticado</p> }));
beforeEach(() => {
  mocks.redirect.mockImplementation((path) => { throw new Error(`Redirect: ${path}`); });
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("Server-side dashboard access (#33)", () => {
  it("verifies the user on the server before rendering their dashboard", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "student" } }, error: null });
    render(await ProjectsPage());
    expect(mocks.getUser).toHaveBeenCalledOnce();
    expect(screen.getByText("Painel autenticado")).toBeInTheDocument();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it.each([
    { data: { user: null }, error: null },
    { data: { user: { id: "invalid" } }, error: new Error("Invalid token") },
  ])("redirects invalid sessions to login", async (session) => {
    mocks.getUser.mockResolvedValue(session);
    await expect(ProjectsPage()).rejects.toThrow("Redirect: /login?next=%2Fprojects");
  });
});
