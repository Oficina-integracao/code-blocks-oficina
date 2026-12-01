import type { StudentStatus } from "@/core/domain/entities/students";

/** Formato de um aluno na resposta de GET /api/admin/students. */
export interface StudentResponse {
  id: string;
  email: string;
  full_name: string | null;
  role: "ALUNO";
  status: StudentStatus;
  projects_count: number;
  created_at: string;
}
