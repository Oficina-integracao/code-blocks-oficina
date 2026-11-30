import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { UserRole } from "@/core/domain/entities/models";
import { NotFoundError, ValidationError } from "@/core/domain/errors/domain-errors";
import { ProfileRepository } from "@/lib/repositories/profile-repository";

const row = {
  id: "2e0fd291-a67b-40fa-8dc4-bb5013063f11",
  email: "aluno1@utfpr.edu.br",
  full_name: "Aluno Exemplo",
  role: "ALUNO",
  created_at: "2026-09-19T08:00:00Z",
  updated_at: "2026-09-20T08:00:00Z",
};

const profile = {
  id: row.id,
  email: row.email,
  fullName: row.full_name,
  role: "ALUNO",
  createdAt: row.created_at,
  updatedAt: row.updated_at,
};

type Result = { data: unknown; error: { message: string } | null };

function createRepository(result: Result) {
  const calls: Array<[string, unknown[]]> = [];
  const query: Record<string, unknown> = {
    then: (resolve: (value: Result) => unknown) => Promise.resolve(result).then(resolve),
  };
  for (const method of ["select", "eq", "order", "update", "maybeSingle"]) {
    query[method] = (...args: unknown[]) => {
      calls.push([method, args]);
      return query;
    };
  }
  const from = vi.fn(() => query);
  const client = { from } as unknown as SupabaseClient;
  return { repository: new ProfileRepository(client), from, calls };
}

describe("ProfileRepository.findById", () => {
  it("retorna o perfil mapeado para a entidade de dominio", async () => {
    const { repository, from, calls } = createRepository({ data: row, error: null });

    await expect(repository.findById(row.id)).resolves.toEqual(profile);
    expect(from).toHaveBeenCalledWith("profiles");
    expect(calls).toContainEqual(["eq", ["id", row.id]]);
  });

  it("retorna null quando o perfil nao existe", async () => {
    const { repository } = createRepository({ data: null, error: null });

    await expect(repository.findById(row.id)).resolves.toBeNull();
  });
});

describe("ProfileRepository.isAdmin", () => {
  it.each([
    ["ADMIN", true],
    ["ALUNO", false],
  ])("para o papel %s retorna %s", async (role, expected) => {
    const { repository } = createRepository({ data: { ...row, role }, error: null });

    await expect(repository.isAdmin(row.id)).resolves.toBe(expected);
  });

  it("retorna false quando o perfil nao existe", async () => {
    const { repository } = createRepository({ data: null, error: null });

    await expect(repository.isAdmin(row.id)).resolves.toBe(false);
  });
});

describe("ProfileRepository por papel", () => {
  it("lista somente alunos, ordenados pela data de cadastro", async () => {
    const { repository, calls } = createRepository({ data: [row], error: null });

    await expect(repository.listStudents()).resolves.toEqual([profile]);
    expect(calls).toContainEqual(["eq", ["role", "ALUNO"]]);
    expect(calls).toContainEqual(["order", ["created_at", { ascending: true }]]);
  });

  it("retorna lista vazia quando nao ha alunos", async () => {
    const { repository } = createRepository({ data: [], error: null });

    await expect(repository.listStudents()).resolves.toEqual([]);
  });

  it("lista administradores", async () => {
    const data = [{ ...row, role: "ADMIN" }];
    const { repository, calls } = createRepository({ data, error: null });

    await expect(repository.listAdmins()).resolves.toEqual([{ ...profile, role: "ADMIN" }]);
    expect(calls).toContainEqual(["eq", ["role", "ADMIN"]]);
  });
});

describe("ProfileRepository.updateRole", () => {
  it("atualiza o papel e retorna o perfil", async () => {
    const data = { ...row, role: "ADMIN" };
    const { repository, calls } = createRepository({ data, error: null });

    await expect(repository.updateRole(row.id, "ADMIN")).resolves.toEqual({
      ...profile,
      role: "ADMIN",
    });
    expect(calls).toContainEqual(["update", [{ role: "ADMIN" }]]);
    expect(calls).toContainEqual(["eq", ["id", row.id]]);
  });

  it("lanca NotFoundError quando nenhuma linha e atualizada", async () => {
    const { repository } = createRepository({ data: null, error: null });

    await expect(repository.updateRole(row.id, "ADMIN")).rejects.toThrow(NotFoundError);
  });

  it("rejeita papel invalido sem acessar o banco", async () => {
    const { repository, from } = createRepository({ data: null, error: null });

    await expect(repository.updateRole(row.id, "ROOT" as UserRole)).rejects.toThrow(
      ValidationError,
    );
    expect(from).not.toHaveBeenCalled();
  });
});

describe("ProfileRepository com falha no banco", () => {
  const failure = { data: null, error: { message: "detalhe interno" } };

  it.each<[string, (repository: ProfileRepository) => Promise<unknown>]>([
    ["findById", (repository) => repository.findById(row.id)],
    ["isAdmin", (repository) => repository.isAdmin(row.id)],
    ["listStudents", (repository) => repository.listStudents()],
    ["updateRole", (repository) => repository.updateRole(row.id, "ADMIN")],
  ])("%s lanca erro sem expor a mensagem do banco", async (_name, run) => {
    const { repository } = createRepository(failure);

    await expect(run(repository)).rejects.toThrow(new Error("Falha ao acessar perfis."));
  });
});
