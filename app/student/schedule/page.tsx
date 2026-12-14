import type { Metadata } from "next";
import Link from "next/link";
import { Globe, Video } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { LESSON_COLS, toCalLesson, type LessonDbRow } from "@/lib/calendar";
import { meetingDomain } from "@/lib/format";
import { getStudentContext } from "@/lib/student/queries";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { RescheduleCards } from "@/components/calendar/RescheduleCards";
import { RequestRescheduleDialog } from "@/components/calendar/RequestRescheduleDialog";
import { NextLessonCard } from "@/components/student/NextLessonCard";
import { acceptReschedule, counterReschedule, declineReschedule } from "./actions";

export const metadata: Metadata = { title: "My Schedule" };

export default async function StudentSchedulePage() {
  const { profile } = await requireRole("student");
  const tz = profile.timezone;
  const supabase = await createClient();
  // RLS returns only this student's lessons (individual + their groups').
  const [{ data }, ctx] = await Promise.all([
    supabase.from("lessons_with_url").select(LESSON_COLS).eq("status", "scheduled")
      .gte("start_time", new Date(Date.now() - 3 * 3.6e6).toISOString()).order("start_time").limit(40),
    getStudentContext(profile.id),
  ]);
  const rows = ((data ?? []) as LessonDbRow[]).filter((r) => Date.parse(r.end_time) > Date.now());
  const lessons = rows.map((r) => toCalLesson(r, { tz, selfId: profile.id, title: r.kind === "group" ? "Group lesson" : "English lesson", members: [] }));
  const next = lessons[0];
  const nextRow = rows[0];

  // Cards for requests the TUTOR started: Accept / Decline / Propose New Time
  const incoming = lessons.filter((l) => l.pending && !l.pendingMine).map((l) => ({
    lessonId: l.id, title: l.title, whenLabel: l.whenLabel, proposedLabel: l.proposedLabel ?? "", note: l.note, scope: l.scope,
    who: ctx.tutorName, defaultDate: l.date, defaultTime: l.time,
  }));

  return (
    <div className="max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-semibold">My schedule</h1>
        <span className="inline-flex items-center gap-1 rounded-full border border-scola-line bg-white px-2.5 py-1 text-xs text-slate-600"><Globe size={13} />{tz}</span>
      </div>
      <RescheduleCards items={incoming} accept={acceptReschedule} decline={declineReschedule} counter={counterReschedule} />
      {next && nextRow && (
        <NextLessonCard lessonId={next.id} title={next.title} whenLabel={next.whenLabel} startIso={nextRow.start_time} endIso={nextRow.end_time}
          meetingUrl={next.meetingUrl} tutorName={ctx.tutorName} />
      )}
      {lessons.length === 0 ? <p className="text-sm text-slate-500">No upcoming lessons.</p> : (
        <>
          <h2 className="mb-2 font-medium">Upcoming</h2>
          <div className="space-y-3">
            {lessons.map((l) => (
              <Card key={l.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{l.whenLabel}</p>
                    <p className="text-xs text-slate-500">{l.title} with {ctx.tutorName} · {l.durationMin} min</p>
                  </div>
                  {l.pending && <Pill tone="amber">Reschedule pending{l.pendingMine ? " (waiting for your tutor)" : ""}</Pill>}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {l.meetingUrl && <a href={l.meetingUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-scola-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-scola-dark"><Video size={14} />Join · {meetingDomain(l.meetingUrl)}</a>}
                  <Link href={`/student/live/${l.id}`} className="inline-flex items-center rounded-xl border border-scola-line px-3 py-1.5 text-xs text-slate-600 hover:bg-scola-bg">Live room</Link>
                  {l.kind === "individual" && !l.pending && <RequestRescheduleDialog lessonId={l.id} date={l.date} time={l.time} hoursUntil={l.hoursUntil} />}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
