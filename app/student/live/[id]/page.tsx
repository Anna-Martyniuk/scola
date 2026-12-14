import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";
import { UUID } from "@/lib/tutor/validate";
import { StudentRoom } from "@/components/live/StudentRoom";

export const metadata: Metadata = { title: "Live Lesson" };

export default async function StudentRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requireRole("student");
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: only the student's own / group lessons are visible, and the live row only while "Synced".
  const { data } = await supabase.from("lessons_with_url").select("id,kind,start_time,status,meeting_url").eq("id", id).maybeSingle();
  const l = data as { id: string; kind: string; start_time: string; status: string; meeting_url: string | null } | null;
  if (!l) notFound();
  const [live, ts] = await Promise.all([
    supabase.from("lesson_live_state").select("live_notes,active_stage_state,is_student_synced").eq("lesson_id", id).maybeSingle(),
    supabase.from("tutor_students").select("tutor:profiles!tutor_id(full_name)").eq("student_id", profile.id).maybeSingle(),
  ]);
  const tutorName = (ts.data as unknown as { tutor: { full_name: string } | null } | null)?.tutor?.full_name || "your tutor";
  return (
    <StudentRoom lessonId={id} title={`${l.kind === "group" ? "Group lesson" : "English lesson"} · ${fmtDateTime(l.start_time, profile.timezone)}`}
      tutorName={tutorName} meetingUrl={l.meeting_url} finished={l.status !== "scheduled"}
      initial={live.data as { live_notes: string; active_stage_state: unknown; is_student_synced: boolean } | null} />
  );
}
