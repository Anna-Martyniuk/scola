import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ChatMsg = { id: string; sender_id: string; body: string; created_at: string };

/** Last 100 messages of one student's thread (RLS: only the student and their tutor can read it). */
export async function getThread(studentId: string): Promise<ChatMsg[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("chat_messages").select("id,sender_id,body,created_at")
    .eq("student_id", studentId).order("created_at", { ascending: false }).limit(100);
  return ((data ?? []) as ChatMsg[]).reverse();
}
