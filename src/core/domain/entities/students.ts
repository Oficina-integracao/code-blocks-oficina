import type { UserProfile } from "./models";

export type StudentStatus = "ATIVO" | "PENDENTE" | "NAO_AUTORIZADO";

export interface AuthorizedStudent {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
}

export interface Student {
  id: string;
  email: string;
  fullName: string | null;
  role: "ALUNO";
  status: StudentStatus;
  projectsCount: number;
  createdAt: string;
  authorizationId: string | null;
}

export interface RosterSources {
  profiles: UserProfile[];
  admins: UserProfile[];
  authorizations: AuthorizedStudent[];
  projectCounts: Map<string, number>;
}

const normalize = (email: string) => email.trim().toLowerCase();

function fromProfile(
  profile: UserProfile,
  authorizationId: string | null,
  projectsCount: number,
): Student {
  const { id, email, fullName, createdAt } = profile;
  const status = authorizationId ? "ATIVO" : "NAO_AUTORIZADO";
  return {
    id,
    email,
    fullName,
    role: "ALUNO",
    status,
    projectsCount,
    createdAt,
    authorizationId,
  };
}

function fromAuthorization(authorization: AuthorizedStudent): Student {
  return {
    ...authorization,
    role: "ALUNO",
    status: "PENDENTE",
    projectsCount: 0,
    authorizationId: authorization.id,
  };
}

/** Une perfis de alunos e autorizacoes pelo e-mail, sem diferenciar maiusculas. */
export function buildRoster(sources: RosterSources): Student[] {
  const pending = new Map(sources.authorizations.map((item) => [normalize(item.email), item]));
  const registered = sources.profiles.map((profile) => {
    const key = normalize(profile.email);
    const authorizationId = pending.get(key)?.id ?? null;
    pending.delete(key);
    return fromProfile(profile, authorizationId, sources.projectCounts.get(profile.id) ?? 0);
  });
  sources.admins.forEach((admin) => pending.delete(normalize(admin.email)));
  return [...registered, ...Array.from(pending.values(), fromAuthorization)].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}
