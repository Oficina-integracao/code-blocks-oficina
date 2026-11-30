import type { SupabaseClient } from "@supabase/supabase-js";
import { ForbiddenError, UnauthorizedError } from "@/core/domain/errors/domain-errors";
import { ProfileRepository } from "@/lib/repositories/profile-repository";
import { StudentRepository } from "@/lib/repositories/student-repository";
import { createClient } from "@/lib/supabase/server";
import { StudentService } from "./student-service";

export type AdminAccess =
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "granted"; client: SupabaseClient };

/** Verifica no servidor a sessao e o papel de quem esta chamando. */
export async function getAdminAccess(): Promise<AdminAccess> {
  const client: SupabaseClient = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return { status: "unauthenticated" };
  const isAdmin = await new ProfileRepository(client).isAdmin(data.user.id);
  return isAdmin ? { status: "granted", client } : { status: "forbidden" };
}

export async function createStudentService(): Promise<StudentService> {
  const access = await getAdminAccess();
  if (access.status === "unauthenticated") throw new UnauthorizedError();
  if (access.status === "forbidden") throw new ForbiddenError();
  return new StudentService(
    new ProfileRepository(access.client),
    new StudentRepository(access.client),
  );
}
