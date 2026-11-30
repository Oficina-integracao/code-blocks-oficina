import { buildRoster, type Student } from "@/core/domain/entities/students";
import { NotFoundError } from "@/core/domain/errors/domain-errors";
import type { ProfileRepository } from "@/lib/repositories/profile-repository";
import type { StudentRepository } from "@/lib/repositories/student-repository";
import type { CreateStudentInput } from "@/lib/validation/schemas";

export class StudentService {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly students: StudentRepository,
  ) {}

  async list(): Promise<Student[]> {
    const [profiles, admins, authorizations, projectCounts] = await Promise.all([
      this.profiles.listStudents(),
      this.profiles.listAdmins(),
      this.students.listAuthorizations(),
      this.students.countProjects(),
    ]);
    return buildRoster({ profiles, admins, authorizations, projectCounts });
  }

  authorize(input: CreateStudentInput) {
    return this.students.add({ email: input.email, fullName: input.full_name || null });
  }

  /** Revoga o acesso do aluno sem apagar o perfil nem os projetos dele. */
  async revoke(id: string): Promise<void> {
    const student = (await this.list()).find((item) => item.id === id);
    const authorizationId = student?.authorizationId;
    if (!authorizationId || !(await this.students.remove(authorizationId))) {
      throw new NotFoundError("Student", id);
    }
  }
}
