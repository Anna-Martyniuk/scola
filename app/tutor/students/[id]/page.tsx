import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import {
  getStudent360, getStudentAssignments, getStudentHomework, getStudentLedger, getStudentLessons, getTutorSettings,
} from "@/lib/tutor/queries";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { setStatus } from "../actions";
import { LevelBar } from "@/components/students/LevelBar";
import { RateForm } from "@/components/students/RateForm";
import { MeetingLinkForm } from "@/components/students/MeetingLinkForm";
import { BillingTab, HomeworkTab, MaterialsTab, NextTab } from "@/components/students/StudentTabs";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { getThread } from "@/lib/chat";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Student" };

const TABS = [["next", "Next lesson & history"], ["hw", "Homework & grades"], ["mat", "Assigned materials"], ["pay", "Billing & history"], ["chat", "Chat"]] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const tab = TABS.some(([k]) => k === rawTab) ? (rawTab as string) : "next";
  const { profile } = await requireRole("tutor");
  if (!UUID.test(id)) notFound();

  // A student of another tutor simply does not exist for this tutor (RLS + tutor_id filter).
  const s = await getStudent360(profile.id, id);
  if (!s || !s.student) notFound();
  const tz = profile.timezone;
  const settings = await getTutorSettings(profile.id);
  const paused = s.student.status === "paused";
  const name = s.student.full_name || s.student.email;

  return (
    <div>
      <Link href="/tutor/students" className="mb-3 inline-flex items-center gap-1 text-sm text-scola-primary"><ChevronLeft size={16} />All students</Link>

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-sky-100 text-lg font-semibold text-sky-700">{name[0]?.toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold">{name}</h1>
            <p className="truncate text-xs text-slate-500">{s.student.email}</p>
          </div>
          <Pill tone={paused ? "slate" : "green"}>{paused ? "On pause" : "Active"}</Pill>
          <form action={setStatus}>
            <input type="hidden" name="student_id" value={s.student_id} />
            <input type="hidden" name="status" value={paused ? "active" : "paused"} />
            <SubmitButton variant="ghost" className="!py-1.5 text-xs">{paused ? "Resume" : "Pause / vacation"}</SubmitButton>
          </form>
        </div>
        <LevelBar studentId={s.student_id} level={s.english_level} progress={s.level_progress} />
      </Card>

      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <Card><RateForm studentId={s.student_id} rate={s.lesson_rate} currency={s.currency} /></Card>
        <Card><MeetingLinkForm studentId={s.student_id} customUrl={s.custom_meeting_url} defaultUrl={settings.defaultMeetingUrl} /></Card>
      </div>

      <div className="mb-3 flex gap-2 overflow-x-auto">
        {TABS.map(([key, label]) => (
          <Link key={key} href={`/tutor/students/${id}?tab=${key}`} scroll={false}
            className={cn("shrink-0 rounded-full border px-3 py-1 text-sm",
              tab === key ? "border-scola-primary bg-scola-primary text-white" : "border-scola-line bg-white text-slate-600")}>
            {label}
          </Link>
        ))}
      </div>

      <Card>
        {tab === "next" && <NextTabLoader tutorId={profile.id} studentId={id} tz={tz} />}
        {tab === "hw" && <HomeworkTab rows={await getStudentHomework(id)} tz={tz} />}
        {tab === "mat" && <MaterialsTab rows={await getStudentAssignments(profile.id, id)} tz={tz} />}
        {tab === "chat" && <ChatTab tutorId={profile.id} studentId={id} name={name} />}
        {tab === "pay" && <BillingTab s={s} ledger={await getStudentLedger(profile.id, id)} tz={tz} />}
      </Card>
    </div>
  );
}

async function NextTabLoader({ tutorId, studentId, tz }: { tutorId: string; studentId: string; tz: string }) {
  const { next, history, attendance } = await getStudentLessons(tutorId, studentId);
  return <NextTab next={next} history={history} attendance={attendance} tz={tz} />;
}

async function ChatTab({ tutorId, studentId, name }: { tutorId: string; studentId: string; name: string }) {
  const thread = await getThread(studentId);
  return <ChatPanel studentId={studentId} tutorId={tutorId} selfId={tutorId} otherName={name} initial={thread} />;
}
