import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { getHomework, getStudentContext } from "@/lib/student/queries";
import { getThread } from "@/lib/chat";
import { Card } from "@/components/ui/card";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { HomeworkCard, type HwView } from "@/components/student/HomeworkCard";

export const metadata: Metadata = { title: "Homework & Chat" };

export default async function StudentHomeworkPage() {
  const { profile } = await requireRole("student");
  const [ctx, rows, thread] = await Promise.all([getStudentContext(profile.id), getHomework(profile.id), getThread(profile.id)]);
  const views: HwView[] = rows.map((r) => ({
    id: r.id, title: r.assignment?.title ?? "Homework", instructions: r.assignment?.instructions ?? "", dueIso: r.assignment?.due_at ?? null,
    status: r.status, answer: r.answer_text, grade: r.grade, feedback: r.teacher_feedback, voiceUrl: r.voiceUrl, files: r.files,
  }));
  const todo = views.filter((v) => v.status === "assigned"), review = views.filter((v) => v.status === "submitted"), done = views.filter((v) => v.status === "graded");
  const group = (title: string, list: HwView[]) => list.length > 0 && (
    <section className="space-y-3"><h2 className="font-medium">{title} <span className="text-sm font-normal text-slate-400">({list.length})</span></h2>
      {list.map((h) => <HomeworkCard key={h.id} hw={h} studentId={profile.id} tz={profile.timezone} />)}</section>
  );

  return (
    <div>
      <h1 className="text-xl font-semibold">Homework & chat</h1>
      <p className="mb-4 text-sm text-slate-500">Submit your work and talk to {ctx.tutorName}.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {views.length === 0 && <p className="text-sm text-slate-500">No homework yet. New tasks from your tutor will appear here.</p>}
          {group("To do", todo)}{group("Waiting for review", review)}{group("Graded", done)}
        </div>
        <Card className="self-start lg:sticky lg:top-20">
          {ctx.tutorId
            ? <ChatPanel studentId={profile.id} tutorId={ctx.tutorId} selfId={profile.id} otherName={ctx.tutorName} initial={thread} />
            : <p className="text-sm text-slate-500">You will be able to chat once an admin assigns you a tutor.</p>}
        </Card>
      </div>
    </div>
  );
}
