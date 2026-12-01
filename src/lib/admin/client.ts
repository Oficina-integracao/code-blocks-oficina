import type { CreateStudentInput } from "@/lib/validation/schemas";
import type { StudentResponse } from "./types";

const BASE = "/api/admin/students";
const MESSAGES: Record<number, string> = {
  400: "Dados inválidos. Revise e tente novamente.",
  401: "Sua sessão expirou. Entre novamente para continuar.",
  403: "Você não tem permissão de administrador.",
  404: "Aluno não encontrado. Atualize a lista.",
  409: "Este e-mail já está autorizado.",
};
const FALLBACK = "Não foi possível concluir a operação. Tente novamente.";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  }).catch(() => null);
  if (!response?.ok) throw new Error(MESSAGES[response?.status ?? 0] ?? FALLBACK);
  return (await response.json()) as T;
}

export const adminClient = {
  async list() {
    return (await request<{ students: StudentResponse[] }>(BASE)).students;
  },
  authorize(input: CreateStudentInput) {
    return request(BASE, { method: "POST", body: JSON.stringify(input) });
  },
  revoke(id: string) {
    return request(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};
