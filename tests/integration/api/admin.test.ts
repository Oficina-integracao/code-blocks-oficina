// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "@/app/api/admin/students/[id]/route";
import { GET, POST } from "@/app/api/admin/students/route";
import { createFakeSupabase, type FakeDatabase } from "../../helpers/fake-supabase";

const state = vi.hoisted(() => ({ database: null as unknown }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => createFakeSupabase(state.database as FakeDatabase),
}));

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const STUDENT_ID = "2e0fd291-a67b-40fa-8dc4-bb5013063f11";
const PENDING_ID = "3f1fd291-a67b-40fa-8dc4-bb5013063f22";
const UNKNOWN_ID = "99999999-9999-4999-8999-999999999999";
const date = "2026-09-19T08:00:00Z";

function profile(id: string, email: string, role: string) {
  return { id, email, full_name: email, role, created_at: date, updated_at: date };
}

let database: FakeDatabase;

beforeEach(() => {
  database = {
    userId: ADMIN_ID,
    tables: {
      profiles: [
        profile(ADMIN_ID, "admin@utfpr.edu.br", "ADMIN"),
        profile(STUDENT_ID, "aluno@utfpr.edu.br", "ALUNO"),
      ],
      authorized_students: [
        { id: "a1", email: "aluno@utfpr.edu.br", full_name: null, created_at: date },
        { id: PENDING_ID, email: "novo@utfpr.edu.br", full_name: null, created_at: date },
      ],
    },
    projectCounts: [{ owner_id: STUDENT_ID, projects_count: 3 }],
    failure: null,
  };
  state.database = database;
});

function post(body: string) {
  return POST(new Request("http://localhost/api/admin/students", { method: "POST", body }));
}

function remove(id: string) {
  const request = new Request(`http://localhost/api/admin/students/${id}`, { method: "DELETE" });
  return DELETE(request, { params: { id } });
}

const endpoints: Array<[string, () => Promise<Response>]> = [
  ["GET", () => GET()],
  ["POST", () => post(JSON.stringify({ email: "x@utfpr.edu.br" }))],
  ["DELETE", () => remove(STUDENT_ID)],
];

describe.each(endpoints)("guarda de acesso em %s", (_method, call) => {
  it("responde 401 sem sessao", async () => {
    database.userId = null;

    const response = await call();

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("responde 403 para aluno sem alterar dados", async () => {
    database.userId = STUDENT_ID;

    const response = await call();

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Access denied: Administrator role required",
    });
    expect(database.tables.authorized_students).toHaveLength(2);
  });
});

describe("GET /api/admin/students", () => {
  it("lista alunos com status e contagem de projetos", async () => {
    const response = await GET();
    const { students } = await response.json();

    expect(response.status).toBe(200);
    expect(students).toEqual([
      {
        id: STUDENT_ID,
        email: "aluno@utfpr.edu.br",
        full_name: "aluno@utfpr.edu.br",
        role: "ALUNO",
        status: "ATIVO",
        projects_count: 3,
        created_at: date,
      },
      expect.objectContaining({ id: PENDING_ID, status: "PENDENTE", projects_count: 0 }),
    ]);
  });

  it("responde 500 sem expor detalhes do banco", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    database.failure = { message: "detalhe interno" };

    const response = await GET();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Internal server error" });
  });
});

describe("POST /api/admin/students", () => {
  it("pre-autoriza um e-mail normalizado", async () => {
    const response = await post(
      JSON.stringify({ email: "  Outro@UTFPR.edu.br ", full_name: "  Outro Aluno " }),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      id: expect.any(String),
      email: "outro@utfpr.edu.br",
      role: "ALUNO",
      created_at: expect.any(String),
    });
    expect(database.tables.authorized_students.at(-1)?.full_name).toBe("Outro Aluno");
  });

  it.each([
    ["e-mail invalido", JSON.stringify({ email: "sem-arroba" })],
    ["e-mail longo demais", JSON.stringify({ email: `${"a".repeat(250)}@utfpr.edu.br` })],
    ["corpo sem e-mail", JSON.stringify({})],
    ["JSON quebrado", "{"],
  ])("responde 400 para %s", async (_name, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(database.tables.authorized_students).toHaveLength(2);
  });

  it("responde 409 para e-mail ja autorizado", async () => {
    const response = await post(JSON.stringify({ email: "novo@utfpr.edu.br" }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({ error: "Student already authorized" });
  });
});

describe("DELETE /api/admin/students/:id", () => {
  it.each([
    ["aluno ativo", STUDENT_ID, "aluno@utfpr.edu.br"],
    ["aluno pendente", PENDING_ID, "novo@utfpr.edu.br"],
  ])("remove a autorizacao de %s", async (_name, id, email) => {
    const response = await remove(id);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      success: true,
      message: "Student registration removed successfully",
    });
    const emails = database.tables.authorized_students.map((row) => row.email);
    expect(emails).not.toContain(email);
    expect(database.tables.profiles).toHaveLength(2);
  });

  it.each([
    ["id desconhecido", UNKNOWN_ID],
    ["administrador", ADMIN_ID],
  ])("responde 404 para %s", async (_name, id) => {
    const response = await remove(id);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Student not found" });
  });

  it("responde 400 para id que nao e UUID", async () => {
    expect((await remove("abc")).status).toBe(400);
  });
});
