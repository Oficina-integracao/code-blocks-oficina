import { useCallback, useEffect, useState } from "react";
import { adminClient } from "@/lib/admin/client";
import type { StudentResponse } from "@/lib/admin/types";
import type { CreateStudentInput } from "@/lib/validation/schemas";

function useRoster() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setError("");
    try {
      setStudents(await adminClient.list());
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => void reload(), [reload]);

  return { students, isLoading, error, reload };
}

export function useStudents() {
  const roster = useRoster();

  const authorize = async (input: CreateStudentInput) => {
    await adminClient.authorize(input);
    await roster.reload();
  };

  const revoke = async (id: string) => {
    await adminClient.revoke(id);
    await roster.reload();
  };

  return { ...roster, authorize, revoke };
}
