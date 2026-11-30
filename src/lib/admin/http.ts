import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/core/domain/errors/domain-errors";
import { createStudentSchema, type CreateStudentInput } from "@/lib/validation/schemas";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function toErrorResponse(error: unknown) {
  if (error instanceof ValidationError) return errorResponse(error.message, 400);
  if (error instanceof UnauthorizedError) return errorResponse("Unauthorized", 401);
  if (error instanceof ForbiddenError) return errorResponse(error.message, 403);
  if (error instanceof NotFoundError) return errorResponse("Student not found", 404);
  if (error instanceof ConflictError) return errorResponse(error.message, 409);
  console.error("Admin API failure", error);
  return errorResponse("Internal server error", 500);
}

export async function parseStudentInput(request: Request): Promise<CreateStudentInput> {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    throw new ValidationError("Corpo da requisição inválido.");
  }
  const parsed = createStudentSchema.safeParse(body);
  if (!parsed.success) throw new ValidationError(parsed.error.issues[0].message);
  return parsed.data;
}

export function parseStudentId(id: string): string {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) throw new ValidationError("Identificador de aluno inválido.");
  return parsed.data;
}
