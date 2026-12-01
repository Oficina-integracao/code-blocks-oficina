import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthorizedStudent } from "@/core/domain/entities/students";
import { ConflictError } from "@/core/domain/errors/domain-errors";
import { assertSuccess } from "./assert-success";

const TABLE = "authorized_students";
const COLUMNS = "id, email, full_name, created_at";
const FAILURE = "Falha ao acessar alunos.";
const UNIQUE_VIOLATION = "23505";

interface AuthorizationRow {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

function toAuthorization(row: AuthorizationRow): AuthorizedStudent {
  return { id: row.id, email: row.email, fullName: row.full_name, createdAt: row.created_at };
}

export class StudentRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listAuthorizations(): Promise<AuthorizedStudent[]> {
    const { data, error } = await this.client
      .from(TABLE)
      .select(COLUMNS)
      .order("created_at", { ascending: true });
    assertSuccess(error, FAILURE);
    return ((data ?? []) as AuthorizationRow[]).map(toAuthorization);
  }

  async add(input: { email: string; fullName: string | null }): Promise<AuthorizedStudent> {
    const values = { email: input.email, full_name: input.fullName };
    const query = this.client.from(TABLE).insert(values).select(COLUMNS);
    const { data, error } = await query.single();
    if (error?.code === UNIQUE_VIOLATION) throw new ConflictError("Student already authorized");
    assertSuccess(error, FAILURE);
    return toAuthorization(data as AuthorizationRow);
  }

  async remove(id: string): Promise<boolean> {
    const { data, error } = await this.client.from(TABLE).delete().eq("id", id).select("id");
    assertSuccess(error, FAILURE);
    return (data ?? []).length > 0;
  }

  async countProjects(): Promise<Map<string, number>> {
    const { data, error } = await this.client.rpc("student_project_counts");
    assertSuccess(error, FAILURE);
    const rows = (data ?? []) as Array<{ owner_id: string; projects_count: number | string }>;
    return new Map(rows.map((row) => [row.owner_id, Number(row.projects_count)]));
  }
}
