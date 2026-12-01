import type { UserRole } from "@/core/domain/entities/models";
import { ProfileRepository } from "@/lib/repositories/profile-repository";
import { createClient } from "@/lib/supabase/server";

/** Quem esta navegando, para exibicao. Nao substitui a checagem de acesso no servidor. */
export interface Viewer {
  email: string;
  name: string | null;
  role: UserRole;
}

/** Le a sessao atual; sem sessao ou com falha no Supabase, trata como visitante. */
export async function getViewer(): Promise<Viewer | null> {
  try {
    const client = await createClient();
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return null;
    const profile = await new ProfileRepository(client).findById(data.user.id);
    return {
      email: profile?.email ?? data.user.email ?? "",
      name: profile?.fullName ?? null,
      role: profile?.role ?? "ALUNO",
    };
  } catch {
    return null;
  }
}
