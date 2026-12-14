import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Paperclip } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { getReview } from "@/lib/tutor/homework";
import { fmtDateTime } from "@/lib/format";
import { UUID } from "@/lib/tutor/validate";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { ReviewForm } from "@/components/homework/ReviewForm";
import { MistakesPanel } from "@/components/homework/MistakesPanel";

export const metadata: Metadata = { title: "Review homework" };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requireRole("tutor");
  if (!UUID.test(id)) notFound();
  const data = await getReview(profile.id, id);
  if (!data) notFound(); // not this tutor's assignment
  const { review: r, files, voiceUrl, mistakes, groupName } = data;
  const name = r.student?.full_name || r.student?.email || "Student";
  const graded = r.status === "graded";

  return (
    <div className="max-w-5xl">
      <Link href="/tutor/homework" className="mb-3 inline-flex items-center gap-1 text-sm text-scola-primary"><ChevronLeft size={16} />Homework review</Link>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-semibold">{name}</h1>
        {groupName && <Pill tone="slate">{groupName}</Pill>}
        <Pill tone={graded ? "green" : r.status === "submitted" ? "amber" : "slate"}>{graded ? `Graded ${r.grade}/10` : r.status === "submitted" ? "Needs review" : "Not submitted"}</Pill>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <p className="font-medium">{r.assignment?.title}</p>
            {r.assignment?.instructions && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{r.assignment.instructions}</p>}
            {r.submitted_at && <p className="mt-1 text-xs text-slate-400">Submitted {fmtDateTime(r.submitted_at, profile.timezone)}</p>}
          </Card>
          <Card>
            <p className="mb-2 text-xs font-medium text-slate-500">Student’s answer</p>
            <div className="whitespace-pre-wrap rounded-xl bg-scola-soft p-3 text-sm">{r.answer_text || <span className="text-slate-400">No written answer.</span>}</div>
            {files.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {files.map((f) => f.url
                  ? <a key={f.name} href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs text-sky-700"><Paperclip size={12} />{f.name}</a>
                  : <span key={f.name} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">{f.name} (unavailable)</span>)}
              </div>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card><MistakesPanel submissionId={r.id} studentName={name} mistakes={mistakes} /></Card>
          {r.status === "assigned" ? <Card className="text-sm text-slate-500">The student has not submitted this yet.</Card> : (
            <Card><ReviewForm submissionId={r.id} studentId={r.student_id} grade={r.grade} feedback={r.teacher_feedback} voiceUrl={voiceUrl} regrade={graded} /></Card>
          )}
        </div>
      </div>
    </div>
  );
}
