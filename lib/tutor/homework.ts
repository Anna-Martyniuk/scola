import "server-only";
import { createClient } from "@/lib/supabase/server";

export type InboxRow = {
  id: string; status: "assigned" | "submitted" | "graded"; grade: number | null; submitted_at: string | null; graded_at: string | null;
  student: { full_name: string; email: string } | null; assignment: { title: string; group_id: string | null } | null;
};

export async function getInbox(tutorId: string, filter: "review" | "graded" | "all") {
  const supabase = await createClient();
  let q = supabase.from("homework_submissions")
    .select("id,status,grade,submitted_at,graded_at,student:profiles!student_id(full_name,email),assignment:assignments!inner(title,group_id,tutor_id)")
    .eq("assignment.tutor_id", tutorId).neq("status", "assigned")
    .order("submitted_at", { ascending: false, nullsFirst: false }).limit(100);
  if (filter === "review") q = q.eq("status", "submitted");
  if (filter === "graded") q = q.eq("status", "graded");
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as InboxRow[];

  const gids = [...new Set(rows.map((r) => r.assignment?.group_id).filter((g): g is string => !!g))];
  const { data: gr } = gids.length ? await supabase.from("groups").select("id,name").in("id", gids) : { data: [] };
  const groupNames = new Map(((gr ?? []) as { id: string; name: string }[]).map((g) => [g.id, g.name]));
  const { count } = await supabase.from("homework_submissions")
    .select("id,assignment:assignments!inner(tutor_id)", { count: "exact", head: true })
    .eq("assignment.tutor_id", tutorId).eq("status", "submitted");
  return { rows, groupNames, needsReview: count ?? 0 };
}

export type Review = {
  id: string; status: "assigned" | "submitted" | "graded"; answer_text: string; file_urls: string[]; grade: number | null;
  teacher_feedback: string | null; voice_note_url: string | null; submitted_at: string | null; student_id: string;
  student: { full_name: string; email: string } | null;
  assignment: { id: string; title: string; instructions: string; group_id: string | null; tutor_id: string } | null;
};
export type MistakeRow = { id: string; wrong_text: string; right_text: string; note: string | null };

export async function getReview(tutorId: string, id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("homework_submissions")
    .select("id,status,answer_text,file_urls,grade,teacher_feedback,voice_note_url,submitted_at,student_id,student:profiles!student_id(full_name,email),assignment:assignments(id,title,instructions,group_id,tutor_id)")
    .eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  const r = data as unknown as Review | null;
  if (!r || r.assignment?.tutor_id !== tutorId) return null;

  // Private buckets -> short-lived signed URLs (tutor may read their students' folders).
  const paths = (r.file_urls ?? []).filter((p) => !/^https?:\/\//.test(p));
  const signed = paths.length ? (await supabase.storage.from("homework").createSignedUrls(paths, 3600)).data ?? [] : [];
  const byPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const files = (r.file_urls ?? []).map((p) => ({ name: p.split("/").pop() ?? p, url: /^https?:\/\//.test(p) ? p : byPath.get(p) ?? null }));
  const voiceUrl = r.voice_note_url ? (await supabase.storage.from("voice-notes").createSignedUrl(r.voice_note_url, 3600)).data?.signedUrl ?? null : null;
  const { data: m } = await supabase.from("mistake_basket").select("id,wrong_text,right_text,note").eq("submission_id", id).order("created_at");
  let groupName: string | null = null;
  if (r.assignment?.group_id) {
    const { data: g } = await supabase.from("groups").select("name").eq("id", r.assignment.group_id).maybeSingle();
    groupName = (g as { name: string } | null)?.name ?? null;
  }
  return { review: r, files, voiceUrl, mistakes: (m ?? []) as MistakeRow[], groupName };
}
