import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { StudentBilling } from "@/lib/tutor/types";

export type ParentSummary = {
  student: { name: string; timezone: string; level: string; progress: number };
  payment: StudentBilling;
  attendance: { start_time: string; status: "present" | "no_show" | "excused"; summary: string | null }[];
  ledger: { created_at: string; delta_lessons: number; amount: number; currency: string; description: string }[];
  grades: { title: string; grade: number; feedback: string | null; graded_at: string }[];
};
export const PARENT_TOKEN = /^[0-9a-f]{48}$/;

/** SECURITY DEFINER SQL function: returns data only for a valid, non-revoked, non-expired link. */
export async function getParentSummary(token: string): Promise<ParentSummary | null> {
  if (!PARENT_TOKEN.test(token)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("parent_summary", { p_token: token });
  if (error || !data) return null;
  return data as ParentSummary;
}
