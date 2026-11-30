import type { SupabaseClient } from "@supabase/supabase-js";
import { isValidUserRole, type UserProfile, type UserRole } from "@/core/domain/entities/models";
import { NotFoundError, ValidationError } from "@/core/domain/errors/domain-errors";
import { assertSuccess } from "./assert-success";

const COLUMNS = "id, email, full_name, role, created_at, updated_at";
const FAILURE = "Falha ao acessar perfis.";

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

function toProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ProfileRepository {
  constructor(private readonly client: SupabaseClient) {}

  async findById(id: string): Promise<UserProfile | null> {
    const query = this.client.from("profiles").select(COLUMNS).eq("id", id);
    const { data, error } = await query.maybeSingle();
    assertSuccess(error, FAILURE);
    return data ? toProfile(data as ProfileRow) : null;
  }

  async isAdmin(id: string): Promise<boolean> {
    return (await this.findById(id))?.role === "ADMIN";
  }

  listStudents(): Promise<UserProfile[]> {
    return this.listByRole("ALUNO");
  }

  listAdmins(): Promise<UserProfile[]> {
    return this.listByRole("ADMIN");
  }

  async updateRole(id: string, role: UserRole): Promise<UserProfile> {
    if (!isValidUserRole(role)) throw new ValidationError("Papel de usuário inválido.");
    const query = this.client.from("profiles").update({ role }).eq("id", id).select(COLUMNS);
    const { data, error } = await query.maybeSingle();
    assertSuccess(error, FAILURE);
    if (!data) throw new NotFoundError("Profile", id);
    return toProfile(data as ProfileRow);
  }

  private async listByRole(role: UserRole): Promise<UserProfile[]> {
    const { data, error } = await this.client
      .from("profiles")
      .select(COLUMNS)
      .eq("role", role)
      .order("created_at", { ascending: true });
    assertSuccess(error, FAILURE);
    return ((data ?? []) as ProfileRow[]).map(toProfile);
  }
}
