import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SavedWorkspacePage from "@/app/workspace/[id]/page";
import { savedProject } from "../../helpers/projects";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), redirect: vi.fn(), notFound: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser } }) }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, notFound: mocks.notFound }));
vi.mock("@/components/workspace/saved-workspace-project", () => ({ default: ({ projectId }: { projectId: string }) => <p>Projeto: {projectId}</p> }));
beforeEach(() => {
  mocks.redirect.mockImplementation((path) => { throw new Error(`Redirect: ${path}`); });
  mocks.notFound.mockImplementation(() => { throw new Error("Not found"); });
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("Saved workspace server route (#34)", () => {
  it("requires a verified server session for the exact project route", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(SavedWorkspacePage({ params: { id: savedProject.id } })).rejects.toThrow(
      `Redirect: /login?next=${encodeURIComponent(`/workspace/${savedProject.id}`)}`,
    );
  });

  it("passes only the validated ID to the authenticated project loader", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "student" } }, error: null });
    render(await SavedWorkspacePage({ params: { id: savedProject.id } }));
    expect(screen.getByText(`Projeto: ${savedProject.id}`)).toBeInTheDocument();
  });

  it("rejects invalid IDs before mounting a project loader", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "student" } }, error: null });
    await expect(SavedWorkspacePage({ params: { id: "invalid" } })).rejects.toThrow("Not found");
  });
});
