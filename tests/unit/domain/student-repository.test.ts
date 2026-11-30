import { describe, expect, it } from "vitest";
import { ConflictError } from "@/core/domain/errors/domain-errors";
import { StudentRepository } from "@/lib/repositories/student-repository";
import { createFakeSupabase, type FakeDatabase } from "../../helpers/fake-supabase";

const row = {
  id: "auth-1",
  email: "ana@utfpr.edu.br",
  full_name: null,
  created_at: "2026-09-19T08:00:00Z",
};

function setup(overrides: Partial<FakeDatabase> = {}) {
  const database: FakeDatabase = {
    userId: null,
    tables: { authorized_students: [row] },
    projectCounts: [],
    failure: null,
    ...overrides,
  };
  return { database, repository: new StudentRepository(createFakeSupabase(database)) };
}

describe("StudentRepository", () => {
  it("lista as autorizacoes mapeadas", async () => {
    await expect(setup().repository.listAuthorizations()).resolves.toEqual([
      { id: "auth-1", email: row.email, fullName: null, createdAt: row.created_at },
    ]);
  });

  it("cria uma autorizacao", async () => {
    const { repository, database } = setup();

    const created = await repository.add({ email: "bia@utfpr.edu.br", fullName: "Bia" });

    expect(created).toMatchObject({ email: "bia@utfpr.edu.br", fullName: "Bia" });
    expect(database.tables.authorized_students).toHaveLength(2);
  });

  it("lanca ConflictError para e-mail ja autorizado", async () => {
    const { repository } = setup();

    await expect(repository.add({ email: row.email, fullName: null })).rejects.toThrow(
      ConflictError,
    );
  });

  it.each([
    ["auth-1", true],
    ["inexistente", false],
  ])("remove %s e informa se havia registro: %s", async (id, expected) => {
    await expect(setup().repository.remove(id)).resolves.toBe(expected);
  });

  it("converte a contagem de projetos em mapa por aluno", async () => {
    const { repository } = setup({
      projectCounts: [{ owner_id: "profile-1", projects_count: "3" }],
    });

    await expect(repository.countProjects()).resolves.toEqual(new Map([["profile-1", 3]]));
  });

  it.each<[string, (repository: StudentRepository) => Promise<unknown>]>([
    ["listAuthorizations", (repository) => repository.listAuthorizations()],
    ["add", (repository) => repository.add({ email: "x@y.com", fullName: null })],
    ["remove", (repository) => repository.remove("auth-1")],
    ["countProjects", (repository) => repository.countProjects()],
  ])("%s lanca erro sem expor a mensagem do banco", async (_name, run) => {
    const { repository } = setup({ failure: { message: "detalhe interno" } });

    await expect(run(repository)).rejects.toThrow(new Error("Falha ao acessar alunos."));
  });
});
