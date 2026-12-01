import { NextResponse } from "next/server";
import type { Student } from "@/core/domain/entities/students";
import { createStudentService } from "@/lib/admin/access";
import { parseStudentInput, toErrorResponse } from "@/lib/admin/http";
import type { StudentResponse } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

function toResponse(student: Student): StudentResponse {
  return {
    id: student.id,
    email: student.email,
    full_name: student.fullName,
    role: student.role,
    status: student.status,
    projects_count: student.projectsCount,
    created_at: student.createdAt,
  };
}

export async function GET() {
  try {
    const service = await createStudentService();
    const students = (await service.list()).map(toResponse);
    return NextResponse.json({ students });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const service = await createStudentService();
    const created = await service.authorize(await parseStudentInput(request));
    const { id, email, createdAt } = created;
    const body = { id, email, role: "ALUNO", created_at: createdAt };
    return NextResponse.json(body, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
