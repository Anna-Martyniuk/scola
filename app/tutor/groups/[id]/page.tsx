import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/roles";
import { getGroupDetail, getGroupLessons } from "@/lib/tutor/groups";
import { getMaterials, getTemplates } from "@/lib/tutor/library";
import { getTutorSettings } from "@/lib/tutor/queries";
import { paymentInfo, BILLING_LABEL } from "@/lib/tutor/billing";
import { fmtDateTime, meetingDomain, money } from "@/lib/format";
import { UUID, scheduleLabel } from "@/lib/tutor/validate";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { SubmitButton } from "@/components/ui/submit-button";
import { GroupDialog } from "@/components/groups/GroupForm";
import { EditMembersDialog } from "@/components/groups/EditMembersDialog";
import { BulkAssignDialog } from "@/components/groups/BulkAssignDialog";
import { LinkEditor } from "@/components/groups/LinkEditor";
import { markPaid } from "@/app/tutor/students/actions";
import { archiveGroup, setMemberStatus, updateGroupMeetingUrl } from "../actions";

export const metadata: Metadata = { title: "Group" };

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requireRole("tutor");
  if (!UUID.test(id)) notFound();
  const detail = await getGroupDetail(profile.id, id);
  if (!detail) notFound(); // another tutor's group does not exist for this tutor
  const { group, members, students } = detail;
  const tz = profile.timezone;
  const [settings, lessons, templates, library] = await Promise.all([
    getTutorSettings(profile.id), getGroupLessons(profile.id, id), getTemplates(), getMaterials(),
  ]);
  const memberIds = new Set(members.map((m) => m.student_id));

  return (
    <div>
      <Link href="/tutor/students?view=groups" className="mb-3 inline-flex items-center gap-1 text-sm text-scola-primary"><ChevronLeft size={16} />All groups</Link>

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold">{group.name}</h1>
            <p className="text-sm text-slate-500">{scheduleLabel(group.schedule)} · {members.length} student{members.length === 1 ? "" : "s"}</p>
            {group.level && <div className="mt-1"><Pill>{group.level}</Pill></div>}
          </div>
          <div className="flex flex-wrap gap-2">
            <GroupDialog group={{ id: group.id, name: group.name, level: group.level, schedule: group.schedule }} />
            <EditMembersDialog groupId={id} students={students.map((s) => ({
              id: s.student_id, name: s.student?.full_name || s.student?.email || "Student", level: s.english_level, member: memberIds.has(s.student_id),
            }))} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-scola-line pt-4">
          <p className="text-sm text-slate-600">Assign one template or material to every active member.</p>
          <BulkAssignDialog groupId={id}
            templates={templates.map((t) => ({ id: t.id, title: t.title }))}
            materials={library.all.map((m) => ({ id: m.id, title: m.title }))} />
        </div>
      </Card>

      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <Card>
          <LinkEditor action={updateGroupMeetingUrl} idName="group_id" idValue={id} customUrl={group.custom_meeting_url} defaultUrl={settings.defaultMeetingUrl} />
        </Card>
        <Card>
          <p className="mb-2 text-xs text-slate-500">Upcoming group lessons</p>
          {lessons.length === 0 ? <p className="text-sm text-slate-500">Nothing scheduled yet.</p> : lessons.map((l) => (
            <p key={l.id} className="flex items-center justify-between gap-2 border-t border-scola-line py-1.5 text-sm first:border-t-0">
              <span>{fmtDateTime(l.start_time, tz)}</span>
              {l.reschedule_status === "pending" && <Pill tone="amber">Reschedule pending</Pill>}
              {l.meeting_url && <span className="truncate text-xs text-slate-400">{meetingDomain(l.meeting_url)}</span>}
            </p>
          ))}
        </Card>
      </div>

      <h2 className="mb-2 font-medium">Members</h2>
      {members.length === 0 ? <p className="text-sm text-slate-500">No members yet — use Edit Members to add students.</p> : (
        <div className="grid gap-3 md:grid-cols-2">
          {members.map(({ student_id, member_status, s }) => {
            const info = paymentInfo(s!, tz);
            const name = s!.student?.full_name || s!.student?.email || "Student";
            const paused = member_status === "paused";
            return (
              <Card key={student_id}>
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 font-semibold text-sky-700">{name[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/tutor/students/${student_id}`} className="block truncate font-medium hover:text-scola-primary">{name}</Link>
                    <div className="mt-1 flex gap-1"><Pill>{s!.english_level}</Pill><Pill tone={paused ? "slate" : "green"}>{paused ? "Paused in group" : "Active"}</Pill></div>
                  </div>
                  <form action={setMemberStatus}>
                    <input type="hidden" name="group_id" value={id} />
                    <input type="hidden" name="student_id" value={student_id} />
                    <input type="hidden" name="status" value={paused ? "active" : "paused"} />
                    <SubmitButton variant="ghost" className="!px-3 !py-1 text-xs">{paused ? "Resume" : "Pause"}</SubmitButton>
                  </form>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-scola-soft p-2.5">
                  <Pill tone={info.tone}>{info.label}</Pill>
                  {info.due && (
                    <form action={markPaid}>
                      <input type="hidden" name="student_id" value={student_id} />
                      <SubmitButton className="!px-3 !py-1 text-xs">Mark Paid</SubmitButton>
                    </form>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-500">{BILLING_LABEL[s!.billing_type]} · {money(s!.lesson_rate, s!.currency)} per lesson — billed individually, also in group lessons</p>
              </Card>
            );
          })}
        </div>
      )}

      <form action={archiveGroup} className="mt-8">
        <input type="hidden" name="group_id" value={id} />
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-500">Archive this group…</summary>
          <p className="my-2 text-xs text-slate-500">The group disappears from your lists. Students and history are kept.</p>
          <SubmitButton variant="ghost" className="!py-1.5 text-xs text-red-700">Confirm archive</SubmitButton>
        </details>
      </form>
    </div>
  );
}
