import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireProjectUser(path: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect(`/login?next=${encodeURIComponent(path)}`);
  return user;
}
