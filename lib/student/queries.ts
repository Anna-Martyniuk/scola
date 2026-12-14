import "server-only";
import { createClient } from "@/lib/supabase/server";

// Everything runs as the signed-in student, so RLS limits each query to their own data.

export async function getStudentContext(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("tutor_students")
    .select("tutor_id,english_level,level_progress,tutor:profiles!tutor_id(full_name)").eq("student_id", studentId).maybeSingle();
  const r = data as unknown as { tutor_id: string; english_level: string; level_progress: number; tutor: { full_name: string } | null } | null;
  return { tutorId: r?.tutor_id ?? null, tutorName: r?.tutor?.full_name || "your tutor", level: r?.english_level ?? "A1", progress: r?.level_progress ?? 0 };
}

export type StudentHw = {
  id: string; status: "assigned" | "submitted" | "graded"; answer_text: string; file_urls: string[]; grade: number | null;
  teacher_feedback: string | null; voice_note_url: string | null; submitted_at: string | null; graded_at: string | null;
  assignment: { title: string; instructions: string; due_at: string | null } | null;
  files: { name: string; url: string | null }[]; voiceUrl: string | null;
};

export async function getHomework(studentId: string): Promise<StudentHw[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("homework_submissions")
    .select("id,status,answer_text,file_urls,grade,teacher_feedback,voice_note_url,submitted_at,graded_at,assignment:assignments(title,instructions,due_at)")
    .eq("student_id", studentId).order("created_at", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as StudentHw[];
  const filePaths = rows.flatMap((r) => r.file_urls ?? []).filter((p) => !/^https?:\/\//.test(p));
  const voicePaths = rows.map((r) => r.voice_note_url).filter((p): p is string => !!p);
  const [f, v] = await Promise.all([
    filePaths.length ? supabase.storage.from("homework").createSignedUrls(filePaths, 3600) : Promise.resolve({ data: [] }),
    voicePaths.length ? supabase.storage.from("voice-notes").createSignedUrls(voicePaths, 3600) : Promise.resolve({ data: [] }),
  ]);
  const fm = new Map((f.data ?? []).map((s) => [s.path, s.signedUrl]));
  const vm = new Map((v.data ?? []).map((s) => [s.path, s.signedUrl]));
  for (const r of rows) {
    r.files = (r.file_urls ?? []).map((p) => ({ name: p.split("/").pop()?.replace(/^[0-9a-f-]{36}-/, "") ?? p, url: /^https?:\/\//.test(p) ? p : fm.get(p) ?? null }));
    r.voiceUrl = r.voice_note_url ? vm.get(r.voice_note_url) ?? null : null;
  }
  return rows;
}

type Mat = { id: string; title: string; kind: string; storage_path: string | null; url: string | null; config: { cards?: { front: string; back: string }[] } | null };
export type AssignedItem = {
  id: string; title: string; instructions: string; created_at: string; due_at: string | null;
  materials: (Mat & { signed?: string | null })[]; notes: string | null;
};

export async function getAssignedMaterials(): Promise<AssignedItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("assignments")
    .select("id,title,instructions,due_at,created_at,material:materials(id,title,kind,storage_path,url,config),template:templates(prewritten_notes,template_items(position,material:materials(id,title,kind,storage_path,url,config)))")
    .order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error(error.message);
  type Row = { id: string; title: string; instructions: string; due_at: string | null; created_at: string; material: Mat | null;
    template: { prewritten_notes: string; template_items: { position: number; material: Mat | null }[] } | null };
  const items = ((data ?? []) as unknown as Row[]).map((r): AssignedItem => ({
    id: r.id, title: r.title, instructions: r.instructions, due_at: r.due_at, created_at: r.created_at,
    notes: r.template?.prewritten_notes || null,
    materials: [r.material, ...(r.template?.template_items ?? []).sort((a, b) => a.position - b.position).map((i) => i.material)].filter((m): m is Mat => !!m),
  }));
  const paths = [...new Set(items.flatMap((i) => i.materials.map((m) => m.storage_path)).filter((p): p is string => !!p))];
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("materials").createSignedUrls(paths, 3600);
    const map = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
    for (const i of items) for (const m of i.materials) m.signed = m.storage_path ? map.get(m.storage_path) ?? null : null;
  }
  return items;
}

export async function getLessonNotes() {
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("id,start_time,kind,summary").eq("status", "completed")
    .not("summary", "is", null).order("start_time", { ascending: false }).limit(20);
  return (data ?? []) as { id: string; start_time: string; kind: string; summary: string }[];
}

export type MistakeCard = { id: string; wrong_text: string; right_text: string; note: string | null; mastered: boolean };
export async function getMistakes(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("mistake_basket").select("id,wrong_text,right_text,note,mastered")
    .eq("student_id", studentId).order("created_at", { ascending: false }).limit(300);
  return (data ?? []) as MistakeCard[];
}

export async function getProgress(studentId: string) {
  const supabase = await createClient();
  const [att, grades, mistakes] = await Promise.all([
    supabase.from("attendance_records").select("status,lesson:lessons(start_time,kind,summary)").eq("student_id", studentId).limit(200),
    supabase.from("homework_submissions").select("grade,graded_at,assignment:assignments(title)").eq("student_id", studentId)
      .eq("status", "graded").order("graded_at", { ascending: false }).limit(8),
    supabase.from("mistake_basket").select("mastered").eq("student_id", studentId),
  ]);
  type A = { status: "present" | "no_show" | "excused"; lesson: { start_time: string; kind: string; summary: string | null } | null };
  const attendance = ((att.data ?? []) as unknown as A[]).filter((a) => a.lesson)
    .sort((a, b) => Date.parse(b.lesson!.start_time) - Date.parse(a.lesson!.start_time));
  const g = ((grades.data ?? []) as unknown as { grade: number; graded_at: string; assignment: { title: string } | null }[]).reverse();
  const m = (mistakes.data ?? []) as { mastered: boolean }[];
  return { attendance, grades: g, mistakesTotal: m.length, mistakesMastered: m.filter((x) => x.mastered).length };
}
