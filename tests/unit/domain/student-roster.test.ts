import { describe, expect, it } from "vitest";
import type { UserProfile } from "@/core/domain/entities/models";
import { buildRoster, type AuthorizedStudent } from "@/core/domain/entities/students";

const profile: UserProfile = {
  id: "profile-1",
  email: "Ana@utfpr.edu.br",
  fullName: "Ana",
  role: "ALUNO",
  createdAt: "2026-09-20T08:00:00Z",
  updatedAt: "2026-09-20T08:00:00Z",
};

const authorization: AuthorizedStudent = {
  id: "auth-1",
  email: "ana@utfpr.edu.br",
  fullName: "Ana Pre-cadastro",
  createdAt: "2026-09-19T08:00:00Z",
};

const empty = { profiles: [], admins: [], authorizations: [], projectCounts: new Map() };

describe("buildRoster", () => {
  it("marca como ATIVO o perfil autorizado, ignorando a caixa do e-mail", () => {
    const roster = buildRoster({
      ...empty,
      profiles: [profile],
      authorizations: [authorization],
      projectCounts: new Map([["profile-1", 3]]),
    });

    expect(roster).toEqual([
      {
        id: "profile-1",
        email: "Ana@utfpr.edu.br",
        fullName: "Ana",
        role: "ALUNO",
        status: "ATIVO",
        projectsCount: 3,
        createdAt: profile.createdAt,
        authorizationId: "auth-1",
      },
    ]);
  });

  it("marca como PENDENTE o e-mail autorizado que ainda nao entrou", () => {
    const [student] = buildRoster({ ...empty, authorizations: [authorization] });

    expect(student).toMatchObject({
      id: "auth-1",
      status: "PENDENTE",
      projectsCount: 0,
      authorizationId: "auth-1",
    });
  });

  it("marca como NAO_AUTORIZADO o perfil sem autorizacao", () => {
    const [student] = buildRoster({ ...empty, profiles: [profile] });

    expect(student).toMatchObject({ status: "NAO_AUTORIZADO", authorizationId: null });
  });

  it("nao lista autorizacao que pertence a um administrador", () => {
    const admin: UserProfile = { ...profile, id: "admin-1", role: "ADMIN" };

    expect(buildRoster({ ...empty, admins: [admin], authorizations: [authorization] })).toEqual([]);
  });

  it("ordena pela data de cadastro", () => {
    const later = {
      ...authorization,
      id: "auth-2",
      email: "bia@utfpr.edu.br",
      createdAt: "2026-09-25T08:00:00Z",
    };

    const roster = buildRoster({ ...empty, profiles: [profile], authorizations: [later] });

    expect(roster.map((student) => student.id)).toEqual(["profile-1", "auth-2"]);
  });
});
