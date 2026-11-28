import { z } from "zod";
import { createProjectSchema } from "@/lib/validation/schemas";
import type { ProjectPayload } from "./types";
import {
  createdProjectSchema,
  deletedProjectSchema,
  projectDocumentSchema,
  projectIdSchema,
  projectListSchema,
  updatedProjectSchema,
} from "./response-schemas";

export class ProjectRequestError extends Error {
  constructor(
    public readonly status: number,
    message?: string,
  ) {
    super(
      message ??
        {
          401: "Sua sessão expirou. Entre novamente para continuar.",
          403: "Você não tem permissão para acessar este projeto.",
          404: "Projeto não encontrado ou serviço de projetos indisponível.",
        }[status] ??
        "Não foi possível concluir a operação. Tente novamente.",
    );
    this.name = "ProjectRequestError";
  }
}

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ProjectRequestError(0);
  }
  if (!response.ok) throw new ProjectRequestError(response.status);
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success)
    throw new ProjectRequestError(
      502,
      "O serviço retornou uma resposta inválida. Tente novamente.",
    );
  return parsed.data;
}

function projectPath(id: string) {
  return `/api/projects/${projectIdSchema.parse(id)}`;
}

function matchingProject<T extends { id: string }>(project: T, expected: string): T {
  if (project.id !== expected)
    throw new ProjectRequestError(
      502,
      "O serviço retornou um projeto diferente do solicitado. Tente novamente.",
    );
  return project;
}

export const projectsClient = {
  async list(signal?: AbortSignal) {
    return (await request("/api/projects", projectListSchema, { signal })).projects;
  },
  async get(id: string, signal?: AbortSignal) {
    return matchingProject(await request(projectPath(id), projectDocumentSchema, { signal }), id);
  },
  async create(payload: ProjectPayload) {
    return request("/api/projects", createdProjectSchema, {
      method: "POST",
      body: JSON.stringify(createProjectSchema.parse(payload)),
    });
  },
  async update(id: string, payload: ProjectPayload) {
    return matchingProject(
      await request(projectPath(id), updatedProjectSchema, {
        method: "PUT",
        body: JSON.stringify(createProjectSchema.parse(payload)),
      }),
      id,
    );
  },
  async remove(id: string) {
    return request(projectPath(id), deletedProjectSchema, { method: "DELETE" });
  },
};
