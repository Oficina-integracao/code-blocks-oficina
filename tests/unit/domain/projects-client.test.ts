import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { projectsClient } from "@/lib/projects/client";
import { projectSummary, savedProject } from "../../helpers/projects";

const fetcher = vi.fn();
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
beforeEach(() => vi.stubGlobal("fetch", fetcher));
afterEach(() => { vi.unstubAllGlobals(); fetcher.mockReset(); });

describe("Projects REST client (#33, #34)", () => {
  it("validates list responses and requests current data with same-origin cookies", async () => {
    fetcher.mockResolvedValue(response({ projects: [projectSummary] }));
    expect(await projectsClient.list()).toEqual([projectSummary]);
    expect(fetcher).toHaveBeenCalledWith("/api/projects", expect.objectContaining({
      credentials: "same-origin", cache: "no-store",
    }));
  });

  it.each([{ projects: [null] }, { projects: [{ ...projectSummary, id: "../admin" }] }, {}])("rejects malformed data", async (payload) => {
    fetcher.mockResolvedValue(response(payload));
    await expect(projectsClient.list()).rejects.toThrow("resposta inválida");
  });

  it("accepts the minimal create and update responses defined by the contract", async () => {
    const { title, workspace_state, generated_code } = savedProject;
    const payload = { title, workspace_state, generated_code };
    fetcher.mockResolvedValueOnce(response({ id: savedProject.id, title, created_at: savedProject.created_at }, 201));
    expect(await projectsClient.create(payload)).toMatchObject({ id: savedProject.id });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual(payload);
    fetcher.mockResolvedValueOnce(response({ id: savedProject.id, updated_at: savedProject.updated_at }));
    await projectsClient.update(savedProject.id, payload);
    expect(fetcher).toHaveBeenLastCalledWith(`/api/projects/${savedProject.id}`, expect.objectContaining({ method: "PUT" }));
  });

  it("loads a full workspace document", async () => {
    fetcher.mockResolvedValue(response(savedProject));
    expect(await projectsClient.get(savedProject.id)).toEqual(savedProject);
  });

  it.each([401, 403, 404, 500])("sanitizes server errors (%i)", async (status) => {
    fetcher.mockResolvedValue(response({ error: "secret diagnostic" }, status));
    await expect(projectsClient.get(savedProject.id)).rejects.toMatchObject({ status });
    await expect(projectsClient.get(savedProject.id)).rejects.not.toThrow("secret diagnostic");
  });

  it("validates project IDs and titles before making requests", async () => {
    await expect(projectsClient.get("../admin")).rejects.toThrow();
    await expect(projectsClient.create({ ...savedProject, title: " " })).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects a response for a different project instead of restoring unrelated data", async () => {
    fetcher.mockImplementation(() => response({ ...savedProject, id: "7b03b865-9118-406a-a63e-f14d18725903" }));
    await expect(projectsClient.get(savedProject.id)).rejects.toThrow("diferente do solicitado");
    await expect(projectsClient.update(savedProject.id, savedProject)).rejects.toThrow("diferente do solicitado");
  });

  it("propagates cancelled requests without turning them into a service error", async () => {
    const controller = new AbortController();
    controller.abort();
    fetcher.mockRejectedValue(new DOMException("Aborted", "AbortError"));
    await expect(projectsClient.list(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  });

  it("rejects a non-JSON success response with a safe message", async () => {
    fetcher.mockResolvedValue(new Response("<html>unavailable</html>"));
    await expect(projectsClient.list()).rejects.toThrow("resposta inválida");
  });
});
