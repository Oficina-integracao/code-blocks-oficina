import { beforeEach, describe, expect, it, vi } from "vitest";
import { getViewer } from "@/lib/session/viewer";

const { createClient, getUser, findById } = vi.hoisted(() => ({
  createClient: vi.fn(),
  getUser: vi.fn(),
  findById: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/repositories/profile-repository", () => ({
  ProfileRepository: vi.fn(() => ({ findById })),
}));

const user = { id: "u-1", email: "aluno@example.invalid" };

beforeEach(() => {
  vi.clearAllMocks();
  createClient.mockResolvedValue({ auth: { getUser } });
});

describe("getViewer", () => {
  it("trata quem nao tem sessao como visitante", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(getViewer()).resolves.toBeNull();
    expect(findById).not.toHaveBeenCalled();
  });

  it("trata erro de sessao como visitante", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error("expirada") });

    await expect(getViewer()).resolves.toBeNull();
  });

  it("usa o perfil para nome, e-mail e papel", async () => {
    getUser.mockResolvedValue({ data: { user }, error: null });
    findById.mockResolvedValue({ email: "prof@example.invalid", fullName: "Prof", role: "ADMIN" });

    await expect(getViewer()).resolves.toEqual({
      email: "prof@example.invalid",
      name: "Prof",
      role: "ADMIN",
    });
    expect(findById).toHaveBeenCalledWith("u-1");
  });

  it("assume o menor privilegio quando o perfil ainda nao existe", async () => {
    getUser.mockResolvedValue({ data: { user }, error: null });
    findById.mockResolvedValue(null);

    await expect(getViewer()).resolves.toEqual({
      email: "aluno@example.invalid",
      name: null,
      role: "ALUNO",
    });
  });

  it("nao derruba a pagina quando o Supabase falha", async () => {
    createClient.mockRejectedValue(new Error("sem variaveis de ambiente"));

    await expect(getViewer()).resolves.toBeNull();
  });
});
